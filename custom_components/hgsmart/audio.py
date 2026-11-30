"""Audio conversion and local transfer helpers for HGSmart feeders."""

from __future__ import annotations

import asyncio
from collections.abc import Awaitable, Callable
from pathlib import Path

AUDIO_VOLUME_DEFAULT = 100.0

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
    """Build the conversion to the S30D's PCM 16-bit 22050 Hz mono WAV.

    The app limits recordings to ten seconds; 250 ms of silence is added on
    each side of that, so the speaker's fade-in and fade-out don't eat the
    useful audio.
    """
    volume_percent = validate_volume_percent(volume_percent)
    audio_filters = ["atrim=duration=10", "asetpts=PTS-STARTPTS"]
    if volume_percent != AUDIO_VOLUME_DEFAULT:
        audio_filters.append(f"volume={volume_percent / 100:g}")
        if volume_percent > AUDIO_VOLUME_DEFAULT:
            audio_filters.append("alimiter=limit=0.95")
    audio_filters += ["adelay=delays=250:all=1", "apad=pad_dur=0.25"]
    return (
        ffmpeg_binary,
        "-y",
        "-i",
        input_source,
        "-filter:a",
        ",".join(audio_filters),
        "-ar",
        "22050",
        "-ac",
        "1",
        "-sample_fmt",
        "s16",
        "-acodec",
        "pcm_s16le",
        "-t",
        "10.5",
        str(output_path),
    )


def validate_volume_percent(value: float) -> float:
    """Validate and normalize a requested source-volume percentage."""
    try:
        normalized = float(value)
    except (TypeError, ValueError) as err:
        raise HGSmartAudioError("Volume must be a percentage from 0 to 200") from err
    if not 0 <= normalized <= 200:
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
    connect_timeout: float = 20.0,
    send_timeout: float = 20.0,
    response_timeout: float = 20.0,
    chunk_size: int = 4_096,
    chunk_delay: float = 0.05,
    finalize_transfer: Callable[[], Awaitable[bool]] | None = None,
) -> None:
    """Send a framed WAV and wait for the feeder's completion response.

    Like the app, the WAV is followed by a ``DSY-AUDIO`` end marker and sent in
    4 KiB chunks 50 ms apart; the feeder answers ``完成接收`` ("reception
    completed") once it has stored the file.
    """
    host, port = parse_endpoint(endpoint)
    payload = audio + b"DSY-AUDIO"
    ack = "完成接收".encode()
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
        while ack not in response:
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
                await asyncio.wait_for(writer.wait_closed(), timeout=5.0)
            except TimeoutError:
                writer.transport.abort()
            except OSError:
                pass

    if transfer_error is not None:
        raise transfer_error
    if not finalized:
        raise HGSmartAudioError(
            f"Feeder at {host}:{port} confirmed the audio, but transfer mode "
            "could not be closed"
        ) from finalize_error
