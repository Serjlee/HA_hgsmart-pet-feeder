"""API client for HGSmart Pet Feeder."""
import asyncio
import json
import logging
import time
import uuid
from collections.abc import Callable
from datetime import datetime, timezone
from typing import Any

import aiohttp

from .const import (
    ATTR_CAPMODE,
    ATTR_CAPSTATUS,
    ATTR_CHOOSEVOICE,
    BASE_URL,
    CLIENT_ID,
    CLIENT_SECRET,
    MAX_PORTIONS,
    MIN_PORTIONS,
    SF_MAX_LID_CLOSE_DELAY,
    SF_MAX_VOICE_PLAY_COUNT,
    SF_MIN_LID_CLOSE_DELAY,
)


class HGSmartAuthError(Exception):
    """Raised when authentication with the HGSmart API fails definitively."""


class HGSmartConnectionError(Exception):
    """Raised when the HGSmart API can't be reached or returns a non-JSON page."""

_LOGGER = logging.getLogger(__name__)


class HGSmartApiClient:
    """API client for HGSmart devices."""

    def __init__(
        self,
        username: str,
        password: str | None = None,
        refresh_token: str | None = None,
        locale: str = "en-US",
        timezone: str = "UTC",
        on_token_refresh: Callable[[str], None] | None = None,
        session: aiohttp.ClientSession | None = None,
    ) -> None:
        """Initialize the API client.

        Args:
            username: Account username
            password: Account password (required for initial login)
            refresh_token: Refresh token (used instead of password if available)
            locale: Locale string (affects strings returned from api)
            timezone: Timezone string (affects timestamps from api)
            on_token_refresh: Called with the new refresh token whenever the
                API issues one, so it can be persisted
            session: Shared session to use (Home Assistant's); without one
                the client opens its own and closes it in close()
        """
        self.username = username
        self.password = password
        self.locale = locale
        self.timezone = timezone
        self.access_token: str | None = None
        self.refresh_token: str | None = refresh_token
        self._on_token_refresh = on_token_refresh
        self._session = session
        self._owns_session = session is None

    def _ensure_session(self) -> aiohttp.ClientSession:
        """Return the shared session, or open the client's own."""
        if self._owns_session and (self._session is None or self._session.closed):
            self._session = aiohttp.ClientSession()
        return self._session

    async def close(self) -> None:
        """Close the client's own session; a shared one is left alone."""
        if self._owns_session and self._session and not self._session.closed:
            await self._session.close()

    def _get_headers(
        self, use_token: bool = True, locale: str | None = None
    ) -> dict[str, str]:
        """Build standard headers for API calls."""
        headers = {
            "User-Agent": "Dart/3.6 (dart:io)",
            "Accept-Language": locale or self.locale,
            "Zoneid": self.timezone,
            "Client": CLIENT_ID,
            "Wunit": "0",
            "Tunit": "0",
            "Content-Type": "application/json",
        }
        if use_token and self.access_token:
            headers["Authorization"] = f"Bearer {self.access_token}"
        return headers

    async def _request(
        self,
        method: str,
        url: str,
        *,
        timeout: float = 10,
        locale: str | None = None,
        **kwargs: Any,
    ) -> dict[str, Any] | None:
        """Execute an API request, refreshing the token once on a 401."""
        session = self._ensure_session()

        async def send() -> dict[str, Any] | None:
            headers = self._get_headers(locale=locale)
            if isinstance(kwargs.get("data"), aiohttp.FormData):
                # Let aiohttp set the multipart Content-Type with its boundary
                del headers["Content-Type"]
            async with session.request(
                method,
                url,
                headers=headers,
                timeout=aiohttp.ClientTimeout(total=timeout),
                **kwargs,
            ) as response:
                try:
                    return await response.json()
                except aiohttp.ContentTypeError:
                    _LOGGER.error("Failed to parse JSON response from %s", url)
                    return None

        try:
            data = await send()
            if data and data.get("code") == 401:
                _LOGGER.info("Token expired, attempting refresh")
                try:
                    refreshed = await self.refresh_access_token()
                except HGSmartConnectionError as err:
                    # Server trouble, not bad credentials: retry next poll
                    _LOGGER.warning("Token refresh failed, will retry: %s", err)
                    return None
                if not refreshed:
                    raise HGSmartAuthError("Token refresh failed; reauthentication required")
                data = await send()
        except (aiohttp.ClientError, asyncio.TimeoutError) as e:
            _LOGGER.exception("Request error to %s: %s", url, e)
            return None

        if data is None:
            return None
        if data.get("code") != 200:
            _LOGGER.error("Request to %s failed: %s", url, data.get("msg"))
            return None
        return data

    async def authenticate(self) -> bool:
        """Authenticate using refresh token if available, otherwise login with password."""
        if self.refresh_token:
            _LOGGER.debug("Attempting authentication with refresh token")
            if await self.refresh_access_token():
                return True
            _LOGGER.warning("Refresh token authentication failed, falling back to login")

        if self.password:
            _LOGGER.debug("Attempting authentication with username/password")
            return await self.login()

        _LOGGER.error("No credentials available for authentication")
        return False

    async def login(self) -> bool:
        """Login with username and password."""
        if not self.password:
            _LOGGER.error("Cannot login: password not provided")
            return False

        url = f"{BASE_URL}/oauth/login"
        payload = {
            "account_num": self.username,
            "pwd": self.password,
            "captcha_uuid": "",
            "client_id": CLIENT_ID,
            "client_secret": CLIENT_SECRET,
        }

        headers = self._get_headers(use_token=False)
        headers["Authorization"] = "Bearer null"

        session = self._ensure_session()

        try:
            async with session.post(
                url, headers=headers, json=payload, timeout=aiohttp.ClientTimeout(total=10)
            ) as response:
                try:
                    data = await response.json()
                except aiohttp.ContentTypeError:
                    _LOGGER.error("Login response was not JSON (got HTML/maintenance page?)")
                    return False

                if data.get("code") == 200:
                    token_data = data.get("data") or {}
                    access = token_data.get("accessToken")
                    refresh = token_data.get("refreshToken")
                    if not access or not refresh:
                        _LOGGER.error("Login response missing tokens")
                        return False
                    self._set_tokens(access, refresh)
                    _LOGGER.debug("Successfully logged in to HGSmart")
                    return True
                else:
                    _LOGGER.error("Login failed: %s", data.get("msg"))
                    return False
        except (aiohttp.ClientError, asyncio.TimeoutError) as e:
            _LOGGER.exception("Login error: %s", e)
            return False

    def _set_tokens(self, access: str, refresh: str) -> None:
        """Store new tokens and report a changed refresh token."""
        self.access_token = access
        changed = refresh != self.refresh_token
        self.refresh_token = refresh
        if changed and self._on_token_refresh:
            self._on_token_refresh(refresh)

    async def refresh_access_token(self) -> bool:
        """Refresh access token using refresh token.

        Returns False if the API rejects the refresh token. Raises
        HGSmartConnectionError if the API can't be reached or answers with
        something other than JSON (outage/maintenance page), since that says
        nothing about whether the token is still valid.
        """
        if not self.refresh_token:
            return False

        url = f"{BASE_URL}/oauth/refreshToken"
        payload = {"refreshtoken": self.refresh_token}

        headers = self._get_headers()

        session = self._ensure_session()

        try:
            async with session.post(
                url, headers=headers, json=payload, timeout=aiohttp.ClientTimeout(total=10)
            ) as response:
                try:
                    data = await response.json()
                except aiohttp.ContentTypeError as err:
                    raise HGSmartConnectionError(
                        f"Token refresh response was not JSON (HTTP {response.status})"
                    ) from err

                if data.get("code") == 200:
                    token_data = data.get("data") or {}
                    access = token_data.get("accessToken")
                    refresh = token_data.get("refreshToken")
                    if not access or not refresh:
                        _LOGGER.error("Token refresh response missing tokens")
                        return False
                    self._set_tokens(access, refresh)
                    _LOGGER.debug("Successfully refreshed token")
                    return True
                else:
                    _LOGGER.error("Token refresh failed: %s", data.get("msg"))
                    return False
        except (aiohttp.ClientError, asyncio.TimeoutError) as e:
            raise HGSmartConnectionError(f"Token refresh error: {e!r}") from e

    async def get_devices(self) -> list[dict[str, Any]]:
        """Get list of all devices."""
        url = f"{BASE_URL}/app/device/list"
        data = await self._request("GET", url)
        devices = data.get("data") if data else None
        return devices if isinstance(devices, list) else []

    async def get_feeder_stats(self, device_id: str) -> dict[str, Any] | None:
        """GET /app/device/feeder/summary/{device_id} — feeder summary.

        The ``data`` object typically includes:

        - ``eating``: list of ``{"type": "1"|"2", "time": int, "duration": int}``
          (bowl id, visit count, total duration in seconds for that bowl).
          type 1 is left bowl, type 2 is right bowl
        - ``remaining``: food remaining (percentage or device-specific scale).
        - ``desiccantExpire``: desiccant days remaining (or similar).
        """
        url = f"{BASE_URL}/app/device/feeder/summary/{device_id}"
        data = await self._request("GET", url)
        if data:
            return data.get("data")
        return None

    async def get_device_attributes(self, device_id: str) -> dict[str, Any] | None:
        """Get device attributes including feeding schedules."""
        url = f"{BASE_URL}/app/device/attribute/{device_id}"
        data = await self._request("GET", url)
        if data:
            return data.get("data")
        return None

    async def get_device_today_events(
        self, device_id: str, *, locale: str | None = None
    ) -> dict[str, Any] | None:
        """Get today's activity log (feeding and eating events).

        Response shape: ``{"events": [...], "total": N}`` where each event has
        createTime, eventDesc, and event keys.

        Requires correct timezone and locale for localized response.
        """
        url = f"{BASE_URL}/app/device/today/{device_id}"
        data = await self._request("GET", url, locale=locale)
        if not data:
            return None
        raw_events = data.get("data")
        if not isinstance(raw_events, list):
            raw_events = []
        return {"events": raw_events, "total": len(raw_events)}

    async def _put_ctrl_command(
        self, device_id: str, identifier: str, value: str
    ) -> bool:
        """Send one ctrl JSON blob via PUT …/attribute/{id} (multipart ``command`` field)."""
        url = f"{BASE_URL}/app/device/attribute/{device_id}"
        command = json.dumps(
            {
                "ctrl": {"identifier": identifier, "value": value},
                "ctrl_time": str(int(time.time() * 1000)),
                "message_id": uuid.uuid1(node=0x8DD711617773, clock_seq=0x8697).hex,
            }
        )
        form = aiohttp.FormData()
        form.add_field("command", command, content_type="application/json")
        return await self._request("PUT", url, data=form) is not None

    async def set_meal_call_sound_mode(
        self, device_id: str, custom_recording: bool
    ) -> bool:
        """Set meal call to built-in voice (False) or custom recording (True).

        The cloud API expects two PUTs in order: ``music`` = ``0``, then
        ``choosevoice`` = ``0`` (default) or ``1`` (custom).
        """
        if not await self._put_ctrl_command(device_id, "music", "0"):
            _LOGGER.error("Meal call: failed to set music for %s", device_id)
            return False
        voice = "1" if custom_recording else "0"
        if not await self._put_ctrl_command(device_id, "choosevoice", voice):
            _LOGGER.error("Meal call: failed to set choosevoice for %s", device_id)
            return False
        _LOGGER.info(
            "Meal call sound set to %s for %s",
            "custom recording" if custom_recording else "default",
            device_id,
        )
        return True

    async def upload_voice_file(
        self, audio: bytes, filename: str = "custom_voice.wav"
    ) -> str | None:
        """Upload a feeder-compatible WAV and return its platform URL."""
        url = f"{BASE_URL}/app/device/uploadVoiceFile"
        form = aiohttp.FormData()
        form.add_field("voiceFile", audio, filename=filename, content_type="audio/wav")
        data = await self._request("POST", url, data=form, timeout=30)
        if data is None:
            return None

        result = data.get("data")
        if isinstance(result, str) and result:
            return result
        if isinstance(result, dict):
            for key in ("url", "fileUrl", "voiceUrl"):
                value = result.get(key)
                if isinstance(value, str) and value:
                    return value
        _LOGGER.error("Voice upload response did not contain a URL")
        return None

    async def set_custom_voice_url(self, device_id: str, url: str) -> bool:
        """Tell the feeder cloud channel where the uploaded custom voice lives."""
        return await self._put_ctrl_command(device_id, "getmusic", url)

    async def prepare_custom_voice_transfer(self, device_id: str) -> bool:
        """Open the feeder's temporary local voice-transfer listener."""
        return await self._put_ctrl_command(device_id, "music", "1")

    async def finish_custom_voice_transfer(self, device_id: str) -> bool:
        """Close the feeder's temporary local voice-transfer listener."""
        return await self._put_ctrl_command(device_id, "music", "0")

    async def activate_custom_voice(self, device_id: str) -> bool:
        """Select the newly transferred custom voice."""
        return await self._put_ctrl_command(device_id, "choosevoice", "1")

    async def set_button_lockout(self, device_id: str, locked: bool) -> bool:
        """Enable or disable physical button lockout (ctrl identifier ``child``)."""
        val = "1" if locked else "0"
        if not await self._put_ctrl_command(device_id, "child", val):
            _LOGGER.error("Button lockout: failed to set child=%s for %s", val, device_id)
            return False
        _LOGGER.info(
            "Button lockout set to %s for %s",
            "on" if locked else "off",
            device_id,
        )
        return True

    async def set_lid_mode(self, device_id: str, capmode_value: str) -> bool:
        """Set SF35 lid mode/speed/delay (ctrl identifier ``capmode``)."""
        from .helpers import parse_capmode

        parsed = parse_capmode(capmode_value)
        if parsed is None or (
            parsed["recognition"]
            and not (SF_MIN_LID_CLOSE_DELAY <= parsed["delay"] <= SF_MAX_LID_CLOSE_DELAY)
        ):
            _LOGGER.error("Invalid capmode value: %s", capmode_value)
            return False
        if not await self._put_ctrl_command(device_id, ATTR_CAPMODE, capmode_value):
            _LOGGER.error("Lid mode: failed to set capmode=%s for %s", capmode_value, device_id)
            return False
        _LOGGER.info("Lid mode set to %s for %s", capmode_value, device_id)
        return True

    async def set_lid_open(self, device_id: str, open_lid: bool) -> bool:
        """Manually open or close the SF35 lid (ctrl identifier ``capstatus``)."""
        val = "1" if open_lid else "0"
        if not await self._put_ctrl_command(device_id, ATTR_CAPSTATUS, val):
            _LOGGER.error("Lid control: failed to set capstatus=%s for %s", val, device_id)
            return False
        _LOGGER.info("Lid %s sent to %s", "open" if open_lid else "close", device_id)
        return True

    async def set_voice_play_count(self, device_id: str, count: int) -> bool:
        """Set SF35 meal-call play count (0=mute, 1-3) via ``choosevoice``."""
        if not 0 <= count <= SF_MAX_VOICE_PLAY_COUNT:
            _LOGGER.error(
                "Invalid voice play count %d (expected 0-%d)",
                count,
                SF_MAX_VOICE_PLAY_COUNT,
            )
            return False
        val = str(count)
        if not await self._put_ctrl_command(device_id, ATTR_CHOOSEVOICE, val):
            _LOGGER.error("Voice play count: failed to set %s=%s for %s", ATTR_CHOOSEVOICE, val, device_id)
            return False
        _LOGGER.info("Voice play count set to %s for %s", val, device_id)
        return True

    async def send_feed_command(self, device_id: str, portions: int = 1) -> bool:
        """Send feed command to device."""
        # Validate portions parameter
        if not MIN_PORTIONS <= portions <= MAX_PORTIONS:
            _LOGGER.error(
                "Invalid portions value: %d. Must be between %d and %d",
                portions, MIN_PORTIONS, MAX_PORTIONS,
            )
            return False

        # "01" + UTC hour + minute + portions, 2-digit decimal: the same frame
        # format the feeder reports in userfoodframe / autofoodframe.
        now_utc = datetime.now(timezone.utc)
        command_value = f"01{now_utc.hour:02d}{now_utc.minute:02d}{portions:02d}"

        result = await self._put_ctrl_command(device_id, "userfoodframe", command_value)

        if result:
            _LOGGER.info("Feed command sent successfully to %s (%d portions)", device_id, portions)
            return True
        return False

    async def reset_desiccant(self, device_id: str) -> bool:
        """Reset desiccant expiration timer."""
        url = f"{BASE_URL}/app/device/feeder/desiccant/{device_id}"
        result = await self._request("PUT", url)

        if result:
            _LOGGER.info("Desiccant reset successfully for %s", device_id)
            return True
        return False

    async def set_food_remaining(self, device_id: str, percentage: int) -> bool:
        """Set food remaining percentage (0-100)."""
        url = f"{BASE_URL}/app/device/feeder/refill"

        # API uses capacity of 200, so convert percentage to that scale
        capacity = 200
        surplus = int((percentage / 100.0) * capacity)

        payload = {
            "deviceId": device_id,
            "capacity": capacity,
            "surplus": surplus,
            "capacityModel": "",
        }

        result = await self._request("PUT", url, json=payload)

        if result:
            _LOGGER.info("Food remaining set to %d%% for %s", percentage, device_id)
            return True
        return False

    async def set_schedule(
        self,
        device_id: str,
        slot: int,
        hour: int,
        minute: int,
        portions: int,
        enabled: bool = True,
        suffix: str = "",
    ) -> bool:
        """Set a feeding schedule slot.

        Args:
            device_id: Device ID
            slot: Slot number (0-5, or 0-9 on SF35)
            hour: Hour in 24-hour UTC format (0-23)
            minute: Minute (0-59)
            portions: Number of portions (1-9, or 1-24 on SF35)
            enabled: Whether the schedule is enabled
            suffix: Trailing plan data (SF35 weekday mask), preserved as-is

        Returns:
            True if successful, False otherwise
        """
        from .helpers import build_plan_value

        command_value = build_plan_value(
            hour, minute, portions, slot, enabled, suffix
        )

        result = await self._put_ctrl_command(device_id, "plan", command_value)

        if result:
            _LOGGER.info(
                "Schedule slot %d set to %02d:%02d UTC, %d portions, enabled=%s for %s",
                slot,
                hour,
                minute,
                portions,
                enabled,
                device_id,
            )
            return True
        return False
