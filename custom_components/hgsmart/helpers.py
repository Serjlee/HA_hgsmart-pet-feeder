"""Helper functions for the HGSmart Pet Feeder integration."""
from collections.abc import Callable
from datetime import datetime, timedelta, timezone
from functools import partial
import logging
import re
from typing import TYPE_CHECKING, Any, TypedDict

from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity import DeviceInfo
from homeassistant.util import dt as dt_util

from .const import (
    ATTR_CAPMODE,
    ATTR_CHILD,
    DOMAIN,
    LID_MODE_ALWAYS_OPEN,
    LID_MODE_RECOGNITION,
    LID_SPEED_FAST,
    LID_SPEED_NORMAL,
    LID_SPEED_SLOW,
    MAX_PORTIONS,
    MAX_SCHEDULE_SLOTS,
    SCHEDULE_SLOTS,
    SF_MAX_LID_CLOSE_DELAY,
    SF_MAX_MANUAL_PORTIONS,
    SF_MAX_SCHEDULE_PORTIONS,
    SF_MIN_LID_CLOSE_DELAY,
    SUPPORTED_MODEL_PREFIXES,
    WEEKDAYS,
)

if TYPE_CHECKING:
    from .coordinator import HGSmartDataUpdateCoordinator

_LOGGER = logging.getLogger(__name__)


class ScheduleSlotData(TypedDict):
    """Typed dictionary for schedule slot data."""

    enabled: bool
    hour: int  # UTC hour
    minute: int
    portions: int
    slot: int
    suffix: str  # trailing data, e.g. "_1111111" UTC weekday mask on SF35


def api_locale_from_hass(hass: HomeAssistant) -> str:
    """Map Home Assistant language to ``Accept-Language`` for the HGSmart API."""
    lang = hass.config.language or "en"
    country = hass.config.country or "US"
    return f"{lang}-{country}"


def api_timezone_from_hass(hass: HomeAssistant) -> str:
    """Use Home Assistant ``time_zone`` for API ``Zoneid`` header."""
    return str(hass.config.time_zone or "UTC")


def get_device_info(device_id: str, device_info: dict[str, Any]) -> DeviceInfo:
    """Build device info dictionary for entities."""
    return DeviceInfo(
        identifiers={(DOMAIN, device_id)},
        name=device_info["name"],
        manufacturer="HGSmart",
        model=device_info["type"],
        sw_version=device_info.get("fwVersion"),
    )


def is_supported_model(device_info: dict[str, Any]) -> bool:
    """Return True for models that have been tested with this integration."""
    return str(device_info.get("type", "")).upper().startswith(SUPPORTED_MODEL_PREFIXES)


def is_sf_model(device_info: dict[str, Any]) -> bool:
    """Return True for SF-series models (e.g. SF35)."""
    return str(device_info.get("type", "")).upper().startswith("SF")


def parse_plan_value(plan_value: str) -> ScheduleSlotData | None:
    """Parse plan value string from API response.

    Format: SHHMMPPD[_MTWTFSS]
    - S: Status (1=Enabled, 0=Disabled, 3=Delete on S25/S30, 2=Deleted on SF35)
    - HH: Hour (00-23) in UTC
    - MM: Minute (00-59)
    - PP: Portions (01-09 on S25/S30, 01-24 on SF35)
    - D: Slot ID (0-5 on S25/S30, 0-9 on SF35)
    - _MTWTFSS: SF35 only, weekday mask Monday..Sunday (1=active), in UTC days

    Example: "10940033" = Enabled, 09:40 UTC, 3 portions, slot 3
    Example: "11100121_1111111" = Enabled, 11:00 UTC, 12 portions, slot 1, every day

    The suffix is kept so it can be written back unchanged.
    """
    if not plan_value or plan_value == "0" or len(plan_value) < 8:
        return None

    try:
        status = int(plan_value[0])
        hour = int(plan_value[1:3])
        minute = int(plan_value[3:5])
        portions = int(plan_value[5:7])
        slot = int(plan_value[7])

        # Validate ranges
        if not (0 <= hour <= 23 and 0 <= minute <= 59):
            _LOGGER.warning(
                "Invalid plan time values (raw: %s): hour=%d, minute=%d",
                plan_value,
                hour,
                minute,
            )
            return None

        if portions == 0 or status in (2, 3):
            return None

        return {
            "enabled": status == 1,
            "hour": hour,
            "minute": minute,
            "portions": portions,
            "slot": slot,
            "suffix": plan_value[8:],
        }
    except (ValueError, IndexError) as e:
        _LOGGER.error("Error parsing plan value %s: %s", plan_value, e)
        return None


def build_plan_value(
    hour: int,
    minute: int,
    portions: int,
    slot: int,
    enabled: bool = True,
    suffix: str = "",
) -> str:
    """Build plan value string for API. See parse_plan_value() for format details."""
    status = 1 if enabled else 0
    return f"{status}{hour:02d}{minute:02d}{portions:02d}{slot}{suffix}"


def shift_weekday_mask(suffix: str, days: int) -> str:
    """Shift an SF35 "_MTWTFSS" weekday mask by ``days`` (positive = later).

    The mask is in UTC days, so it must move when a time change makes the
    schedule cross midnight UTC. Other suffixes are returned unchanged.
    """
    if days % 7 == 0 or not has_weekday_mask(suffix):
        return suffix
    return "_" + "".join(suffix[1 + (i - days) % 7] for i in range(7))


def has_weekday_mask(suffix: str | None) -> bool:
    """Return True if a plan suffix is an SF35 "_MTWTFSS" weekday mask."""
    return (
        isinstance(suffix, str)
        and len(suffix) == 8
        and suffix[0] == "_"
        and set(suffix[1:]) <= {"0", "1"}
    )


def utc_day_offset(
    utc_hour: int, utc_minute: int, *, offset: int | None = None
) -> int:
    """Return how many days the UTC date is ahead of the local date at this time.

    E.g. 01:22 UTC is 19:22 the previous day in US Central, so the offset is 1.
    """
    if offset is not None:
        return -((utc_hour * 60 + utc_minute + offset) // (24 * 60))
    utc_dt = datetime.now(timezone.utc).replace(
        hour=utc_hour, minute=utc_minute, second=0, microsecond=0
    )
    return (utc_dt.date() - dt_util.as_local(utc_dt).date()).days


def mask_to_local_days(suffix: str, utc_hour: int, utc_minute: int) -> list[str]:
    """Convert a UTC weekday mask to local weekday names (mon..sun)."""
    local = shift_weekday_mask(suffix, -utc_day_offset(utc_hour, utc_minute))
    return [day for day, bit in zip(WEEKDAYS, local[1:]) if bit == "1"]


def local_days_to_mask(
    days: list[str], utc_hour: int, utc_minute: int, *, offset: int | None = None
) -> str:
    """Convert local weekday names (mon..sun) to a UTC "_MTWTFSS" mask."""
    local = "_" + "".join("1" if day in days else "0" for day in WEEKDAYS)
    return shift_weekday_mask(local, utc_day_offset(utc_hour, utc_minute, offset=offset))


def parse_batinfo(attributes: dict[str, Any] | None) -> dict[str, Any] | None:
    """Parse the SF35 ``batinfo`` attribute, e.g. "20100".

    Format "PCLLL": P battery present (2) or not (0), C charging (1/0), LLL level
    in percent, 255 when there is no battery. Seen on real devices: "20100"
    (battery, mains), "21100" (charging after mains returned), "00255" (no battery).
    """
    raw = str((attributes or {}).get("batinfo", "")).strip()
    if len(raw) != 5 or not raw.isdigit():
        return None
    level = int(raw[2:])
    present = raw[0] != "0" and level <= 100
    return {
        "present": present,
        "charging": present and raw[1] == "1",
        "level": level if present else None,
    }


def _last_utc_occurrence(hour: int, minute: int) -> datetime | None:
    """Return the most recent past UTC datetime with this time of day."""
    if not (0 <= hour <= 23 and 0 <= minute <= 59):
        return None
    now = dt_util.utcnow()
    when = now.replace(hour=hour, minute=minute, second=0, microsecond=0)
    if when > now:
        when -= timedelta(days=1)
    return when


def parse_auto_feed_frame(raw: Any) -> dict[str, Any] | None:
    """Parse ``autofoodframe``: last scheduled feed.

    SF35 sends "DHHMMPP": D schedule slot, HHMM actual dispense time (UTC), PP
    portions, e.g. "1121614" = slot 1 (shown as schedule 2) dispensed 14
    portions at 12:16 UTC. S25D sends "XXHHMMPP" without a slot, e.g.
    "00090001" = 1 portion at 09:00 UTC; ``slot`` is then None. "0" when
    nothing was dispensed yet. Only the time of day is sent, so the date is
    assumed to be the most recent one with that time.
    """
    raw = str(raw or "").strip()
    if not raw.isdigit():
        return None
    if len(raw) == 7:
        slot: int | None = int(raw[0])
        frame = raw[1:]
    elif len(raw) == 8:
        slot, frame = None, raw[2:]
    else:
        return None
    when = _last_utc_occurrence(int(frame[0:2]), int(frame[2:4]))
    if when is None:
        return None
    return {"time": when, "slot": slot, "portions": int(frame[4:6])}


def parse_manual_feed_frame(raw: Any) -> dict[str, Any] | None:
    """Parse SF35 ``userfoodframe`` "XXHHMMPP": last manual feed.

    HHMM time (UTC), PP portions, e.g. "01034602" = 2 portions at 03:46 UTC.
    XX is 01 or 02, meaning unknown (maybe app vs. button); kept as ``source``.
    """
    raw = str(raw or "").strip()
    if len(raw) != 8 or not raw.isdigit():
        return None
    when = _last_utc_occurrence(int(raw[2:4]), int(raw[4:6]))
    if when is None:
        return None
    return {"time": when, "portions": int(raw[6:8]), "source": raw[0:2]}


def parse_eattime(raw: Any) -> dict[str, Any] | None:
    """Parse SF35 ``eattime`` "SSS_TAG": seconds of the last meal and a tag id.

    TAG is a 15-digit number that stays the same per feeder, likely the RFID
    tag of the pet paired with it.
    """
    seconds, sep, tag = str(raw or "").strip().partition("_")
    if not sep or not seconds.isdigit():
        return None
    return {"seconds": int(seconds), "tag": tag or None}


def get_max_schedule_portions(device_info: dict[str, Any]) -> int:
    """Return the max portions per scheduled meal (SF35 allows 24)."""
    if is_sf_model(device_info):
        return SF_MAX_SCHEDULE_PORTIONS
    return MAX_PORTIONS


def get_max_manual_portions(device_info: dict[str, Any]) -> int:
    """Return the max portions per manual feed (SF35 caps at 6)."""
    if is_sf_model(device_info):
        return SF_MAX_MANUAL_PORTIONS
    return MAX_PORTIONS


_SPEED_TO_CODE = {
    LID_SPEED_FAST: "1",
    LID_SPEED_NORMAL: "2",
    LID_SPEED_SLOW: "3",
}
_CODE_TO_SPEED = {v: k for k, v in _SPEED_TO_CODE.items()}


def parse_capmode(raw: Any) -> dict[str, Any] | None:
    """Parse SF35 ``capmode`` "MSDD": lid recognition mode, close speed, delay.

    - "0000": Always Open (recognition off)
    - "1SDD": Recognition Mode on, speed S (1=Fast, 2=Normal, 3=Slow),
      close delay DD seconds (e.g. "1101" = Fast, 1s).
    """
    text = str(raw or "").strip()
    if len(text) != 4 or not text.isdigit():
        return None
    if text == "0000":
        return {
            "recognition": False,
            "mode": LID_MODE_ALWAYS_OPEN,
            "speed": None,
            "delay": 0,
        }
    if text[0] != "1":
        return None
    speed = _CODE_TO_SPEED.get(text[1])
    delay = int(text[2:4])
    if speed is None or not (1 <= delay <= 99):
        return None
    return {
        "recognition": True,
        "mode": LID_MODE_RECOGNITION,
        "speed": speed,
        "delay": delay,
    }


def build_capmode(
    recognition: bool,
    speed: str = LID_SPEED_FAST,
    delay: int = 1,
) -> str:
    """Build an SF35 ``capmode`` "MSDD" string."""
    if not recognition:
        return "0000"
    code = _SPEED_TO_CODE.get(speed)
    if code is None:
        raise ValueError(f"Unsupported lid close speed: {speed}")
    if not (SF_MIN_LID_CLOSE_DELAY <= delay <= SF_MAX_LID_CLOSE_DELAY):
        raise ValueError(
            f"Lid close delay must be {SF_MIN_LID_CLOSE_DELAY}-{SF_MAX_LID_CLOSE_DELAY}, got {delay}"
        )
    return f"1{code}{delay:02d}"


async def async_set_capmode(
    coordinator: "HGSmartDataUpdateCoordinator",
    device_id: str,
    lid_prefs: dict[str, dict[str, Any]],
    build: Callable[
        [dict[str, Any] | None, dict[str, Any]], tuple[str, dict[str, Any]]
    ],
    error_msg: str,
) -> None:
    """Write build(current capmode, prefs) and remember the returned prefs.

    The prefs keep the recognition speed and delay while the lid is Always Open.
    """
    new_prefs: dict[str, Any] = {}

    def update(raw: Any) -> str:
        nonlocal new_prefs
        new_raw, new_prefs = build(parse_capmode(raw), dict(lid_prefs.get(device_id, {})))
        return new_raw

    await coordinator.async_write_attribute(
        device_id,
        ATTR_CAPMODE,
        update,
        partial(coordinator.api.set_lid_mode, device_id),
        error_msg,
    )
    # Nothing was awaited since the lock was released, so no other write interleaves
    lid_prefs[device_id] = new_prefs
    coordinator.async_update_listeners()


def parse_today_dispensed(events: Any) -> dict[str, Any]:
    """Sum dispensed portions across today's scheduled (1_1) and manual (1_2) events."""
    scheduled = 0
    manual = 0
    feed_count = 0
    last_feed_time: str | None = None
    last_feed_portions: int | None = None

    if isinstance(events, list):
        for item in events:
            if not isinstance(item, dict):
                continue
            code = str(item.get("event", ""))
            if code not in ("1_1", "1_2"):
                continue
            desc = str(item.get("eventDesc") or "")
            match = re.search(r"(\d+)\s*portion", desc, re.IGNORECASE)
            if not match:
                continue
            portions = int(match.group(1))
            if code == "1_1":
                scheduled += portions
            else:
                manual += portions
            feed_count += 1
            if last_feed_time is None:
                last_feed_time = item.get("createTime")
                last_feed_portions = portions

    return {
        "total_portions": scheduled + manual,
        "scheduled_portions": scheduled,
        "manual_portions": manual,
        "feed_count": feed_count,
        "last_feed_time": last_feed_time,
        "last_feed_portions": last_feed_portions,
    }


def is_plan_attribute(key: str) -> bool:
    """Return whether a device attribute represents a schedule slot."""
    return key.startswith("plan") and key[4:].isdigit()


def get_schedule_slot_count(
    device_info: dict[str, Any], attributes: dict[str, Any] | None
) -> int:
    """Return how many schedule slots a device exposes.

    S25/S30 report plan0-plan5; SF35 reports plan0-plan9. SF models get all
    slots even if attributes failed to load, so entities exist from startup.
    """
    if is_sf_model(device_info):
        return MAX_SCHEDULE_SLOTS
    count = SCHEDULE_SLOTS
    for key in attributes or {}:
        if is_plan_attribute(key):
            count = max(count, int(key[4:]) + 1)
    return min(count, MAX_SCHEDULE_SLOTS)

def read_child_lock_raw(device_data: dict[str, Any]) -> str | None:
    """Read child lock value from the attribute payload (GET /device/attribute)."""
    attrs = device_data.get("attributes")
    if not isinstance(attrs, dict):
        return None
    val = attrs.get(ATTR_CHILD)
    if val is None:
        return None
    return str(val).strip()


def is_child_lock_active(raw: str | None) -> bool:
    """Return True when API reports button lockout enabled."""
    if raw is None:
        return False
    return str(raw).strip() == "1"


