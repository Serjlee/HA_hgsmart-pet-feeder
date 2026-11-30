"""Audio conversion and local transfer helpers for HGSmart feeders."""

from __future__ import annotations

import asyncio
from collections.abc import Awaitable, Callable
from pathlib import Path

# The app UI limits recordings to ten seconds. Add a short silence outside that
# useful-audio limit to avoid the speaker's fade-in and fade-out affecting it.
AUDIO_MAX_DURATION = 10
AUDIO_SILENCE_PADDING_DURATION = 0.25
AUDIO_SILENCE_PADDING_MILLISECONDS = 250
AUDIO_MAX_OUTPUT_DURATION = (
    AUDIO_MAX_DURATION + (2 * AUDIO_SILENCE_PADDING_DURATION)
)
AUDIO_SAMPLE_RATE = 22_050
AUDIO_VOLUME_DEFAULT = 100.0
AUDIO_VOLUME_MIN = 0.0
AUDIO_VOLUME_MAX = 200.0
AUDIO_CHUNK_SIZE = 4_096
AUDIO_CHUNK_DELAY = 0.05
AUDIO_CONNECT_TIMEOUT = 20.0
AUDIO_SEND_TIMEOUT = 20.0
AUDIO_RESPONSE_TIMEOUT = 20.0
AUDIO_CLOSE_TIMEOUT = 5.0
AUDIO_TRANSFER_END_MARKER = b"DSY-AUDIO"
AUDIO_TRANSFER_ACK = "完成接收".encode()

# Precomputed 46-byte PCM WAV containing one zero-amplitude sample. This is the
# shortest non-empty audio file representable in the feeder's validated format.
SILENT_WAV = (
    b"RIFF\x26\x00\x00\x00WAVE"
    b"fmt \x10\x00\x00\x00"
    b"\x01\x00\x01\x00\x22\x56\x00\x00\x44\xac\x00\x00\x02\x00\x10\x00"
    b"data\x02\x00\x00\x00\x00\x00"
)


class HGSmartAudioError(Exception):
    """Raised when a custom feeder sound cannot be prepared or transferred."""


def build_ffmpeg_command(
    ffmpeg_binary: str,
    input_source: str,
    output_path: Path,
    *,
    volume_percent: float = AUDIO_VOLUME_DEFAULT,
) -> tuple[str, ...]:
    """Build a feeder-compatible conversion command with protective silence."""
    volume_percent = validate_volume_percent(volume_percent)
    command = [
        ffmpeg_binary,
        "-y",
        "-i",
        input_source,
    ]
    audio_filters = [
        f"atrim=duration={AUDIO_MAX_DURATION}",
        "asetpts=PTS-STARTPTS",
    ]
    if volume_percent != AUDIO_VOLUME_DEFAULT:
        audio_filters.append(f"volume={volume_percent / 100:g}")
        if volume_percent > AUDIO_VOLUME_DEFAULT:
            audio_filters.append("alimiter=limit=0.95")
    audio_filters.extend(
        (
            f"adelay=delays={AUDIO_SILENCE_PADDING_MILLISECONDS}:all=1",
            f"apad=pad_dur={AUDIO_SILENCE_PADDING_DURATION:g}",
        )
    )
    command.extend(("-filter:a", ",".join(audio_filters)))
    command.extend(
        (
            "-ar",
            str(AUDIO_SAMPLE_RATE),
            "-ac",
            "1",
            "-sample_fmt",
            "s16",
            "-acodec",
            "pcm_s16le",
            "-t",
            f"{AUDIO_MAX_OUTPUT_DURATION:g}",
            str(output_path),
        )
    )
    return tuple(command)


def validate_volume_percent(value: float) -> float:
    """Validate and normalize a requested source-volume percentage."""
    try:
        normalized = float(value)
    except (TypeError, ValueError) as err:
        raise HGSmartAudioError("Volume must be a percentage from 0 to 200") from err
    if not AUDIO_VOLUME_MIN <= normalized <= AUDIO_VOLUME_MAX:
        raise HGSmartAudioError("Volume must be a percentage from 0 to 200")
    return normalized


async def async_convert_audio(
    ffmpeg_binary: str,
    input_source: str,
    output_path: Path,
    *,
    volume_percent: float = AUDIO_VOLUME_DEFAULT,
    timeout: float = 60.0,
) -> None:
    """Convert an audio source to the feeder's PCM WAV format."""
    try:
        process = await asyncio.create_subprocess_exec(
            *build_ffmpeg_command(
                ffmpeg_binary,
                input_source,
                output_path,
                volume_percent=volume_percent,
            ),
            stdout=asyncio.subprocess.DEVNULL,
            stderr=asyncio.subprocess.PIPE,
        )
    except OSError as err:
        raise HGSmartAudioError(f"Could not start FFmpeg: {err}") from err
    try:
        _, stderr = await asyncio.wait_for(process.communicate(), timeout=timeout)
    except TimeoutError as err:
        process.kill()
        await process.communicate()
        raise HGSmartAudioError("Audio conversion timed out") from err
    except asyncio.CancelledError:
        process.kill()
        await process.communicate()
        raise

    if process.returncode != 0:
        detail = stderr.decode(errors="replace").strip().splitlines()
        message = detail[-1] if detail else "unknown ffmpeg error"
        raise HGSmartAudioError(f"Audio conversion failed: {message}")


def parse_endpoint(value: str) -> tuple[str, int]:
    """Split the feeder's "host" or "host:port" address; the port defaults to 3333."""
    host, _, port_text = value.strip().partition(":")
    if not host:
        raise HGSmartAudioError(f"Invalid feeder address: {value}")
    try:
        port = int(port_text) if port_text else 3333
    except ValueError as err:
        raise HGSmartAudioError(f"Invalid feeder port: {port_text}") from err
    if not 1 <= port <= 65_535:
        raise HGSmartAudioError(f"Invalid feeder port: {port}")
    return host, port


async def async_send_audio(
    endpoint: str,
    audio: bytes,
    *,
    connect_timeout: float = AUDIO_CONNECT_TIMEOUT,
    send_timeout: float = AUDIO_SEND_TIMEOUT,
    response_timeout: float = AUDIO_RESPONSE_TIMEOUT,
    chunk_size: int = AUDIO_CHUNK_SIZE,
    chunk_delay: float = AUDIO_CHUNK_DELAY,
    finalize_transfer: Callable[[], Awaitable[bool]] | None = None,
) -> None:
    """Send a framed WAV and wait for the feeder's completion response."""
    host, port = parse_endpoint(endpoint)
    payload = audio + AUDIO_TRANSFER_END_MARKER
    transfer_error: BaseException | None = None
    finalize_error: Exception | None = None
    finalized = True
    writer: asyncio.StreamWriter | None = None
    try:
        try:
            reader, writer = await asyncio.wait_for(
                asyncio.open_connection(host, port), timeout=connect_timeout
            )
        except (OSError, TimeoutError) as err:
            raise HGSmartAudioError(
                f"Could not connect to feeder at {host}:{port}"
            ) from err

        try:
            async with asyncio.timeout(send_timeout):
                for offset in range(0, len(payload), chunk_size):
                    writer.write(payload[offset : offset + chunk_size])
                    await writer.drain()
                    await asyncio.sleep(chunk_delay)
        except TimeoutError as err:
            raise HGSmartAudioError(
                f"Sending audio to feeder at {host}:{port} timed out"
            ) from err

        response = bytearray()
        deadline = asyncio.get_running_loop().time() + response_timeout
        while AUDIO_TRANSFER_ACK not in response:
            remaining = deadline - asyncio.get_running_loop().time()
            if remaining <= 0:
                raise TimeoutError
            chunk = await asyncio.wait_for(reader.read(1_024), timeout=remaining)
            if not chunk:
                raise HGSmartAudioError(
                    f"Feeder at {host}:{port} closed the connection without "
                    "confirming the audio transfer"
                )
            response.extend(chunk)
            if len(response) > 8_192:
                raise HGSmartAudioError(
                    f"Feeder at {host}:{port} returned an invalid audio response"
                )
    except TimeoutError as err:
        transfer_error = HGSmartAudioError(
            f"Feeder at {host}:{port} did not confirm the audio transfer"
        )
        transfer_error.__cause__ = err
    except (ConnectionError, OSError) as err:
        transfer_error = HGSmartAudioError(
            f"Audio transfer to feeder at {host}:{port} failed"
        )
        transfer_error.__cause__ = err
    finally:
        if finalize_transfer is not None:
            try:
                finalized = await finalize_transfer()
            except Exception as err:  # noqa: BLE001 - caller-provided cleanup
                finalized = False
                finalize_error = err
        if writer is not None:
            writer.close()
            try:
                await asyncio.wait_for(writer.wait_closed(), timeout=AUDIO_CLOSE_TIMEOUT)
            except TimeoutError:
                writer.transport.abort()
            except OSError:
                pass

    if transfer_error is not None:
        raise transfer_error
    if finalize_error is not None:
        raise HGSmartAudioError(
            f"Feeder at {host}:{port} confirmed the audio, but transfer mode "
            "could not be closed"
        ) from finalize_error
    if not finalized:
        raise HGSmartAudioError(
            f"Feeder at {host}:{port} confirmed the audio, but transfer mode "
            "could not be closed"
        )
