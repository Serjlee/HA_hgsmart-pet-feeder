"""Data update coordinator for HGSmart Pet Feeder."""
import asyncio
from collections import defaultdict
from collections.abc import Awaitable, Callable
from dataclasses import dataclass, field
import logging
from datetime import timedelta
import time
from typing import TYPE_CHECKING, Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ConfigEntryAuthFailed, HomeAssistantError
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed

from .api import HGSmartApiClient, HGSmartAuthError
from .const import ATTR_CAPMODE, ATTR_CHOOSEVOICE, DOMAIN
from .helpers import (
    build_plan_value,
    get_schedule_slot_count,
    has_weekday_mask,
    is_plan_attribute,
    is_sf_model,
    is_supported_model,
    local_days_to_mask,
    parse_plan_value,
    parse_today_dispensed,
)

if TYPE_CHECKING:
    from .schedule_offsets import HGSmartScheduleOffsets

_LOGGER = logging.getLogger(__name__)

# The cloud attribute endpoint lags a successful plan write by a second or
# two. Until it reports what was written (or this many seconds pass), refreshes
# keep the written slot instead of the stale one; otherwise the next write to
# the same slot is built from old data and undoes the previous change.
PENDING_SCHEDULE_TTL = 60

# Write kinds that polls must not overwrite while in flight or just written
SCHEDULE = "schedule"
OPTIMISTIC_ATTRIBUTES = (ATTR_CAPMODE, ATTR_CHOOSEVOICE)

# The device list also reports some attributes (choosevoice), so keep both in step
_ATTRIBUTE_SECTIONS = ("attributes", "device_info")


def _attribute_values(device_data: dict[str, Any], key: str) -> dict[str, Any]:
    return {
        section: device_data[section][key]
        for section in _ATTRIBUTE_SECTIONS
        if key in device_data[section]
    }


def _set_attribute_values(
    device_data: dict[str, Any], key: str, values: dict[str, Any]
) -> None:
    for section in _ATTRIBUTE_SECTIONS:
        if section in values:
            device_data[section][key] = values[section]
        else:
            device_data[section].pop(key, None)


def _merge_schedule_snapshot(
    device_data: dict[str, Any], snapshot: dict[str, Any]
) -> None:
    """Use this snapshot's plans without overwriting unrelated attributes."""
    attributes = {
        key: value
        for key, value in device_data["attributes"].items()
        if not is_plan_attribute(key)
    }
    attributes.update(
        (key, value)
        for key, value in snapshot["attributes"].items()
        if is_plan_attribute(key)
    )
    device_data.update(
        attributes=attributes,
        schedules=snapshot["schedules"],
        schedule_slots=snapshot["schedule_slots"],
        schedule_attributes_available=snapshot["schedule_attributes_available"],
    )


class HGSmartDataUpdateCoordinator(DataUpdateCoordinator):
    """Class to manage fetching HGSmart data."""

    def __init__(self, hass: HomeAssistant, api: HGSmartApiClient, update_interval: int) -> None:
        """Initialize the coordinator."""
        super().__init__(
            hass,
            _LOGGER,
            name=DOMAIN,
            update_interval=timedelta(minutes=update_interval),
        )
        self.api = api
        self.schedule_offsets: HGSmartScheduleOffsets | None = None
        self._locks: defaultdict[tuple[str, str], asyncio.Lock] = defaultdict(asyncio.Lock)
        self._revisions: defaultdict[tuple[str, str], int] = defaultdict(int)
        self._warned_unsupported: set[str] = set()
        self._pending_schedules: dict[tuple[str, int], tuple[float, dict[str, Any]]] = {}

    def get_schedule_lock(self, device_id: str) -> asyncio.Lock:
        """Serialize schedule writes against the device's shared snapshot."""
        return self._locks[(device_id, SCHEDULE)]

    def _written_since(self, device_id: str, kind: str, revision: int) -> bool:
        """Return whether a write of this kind ran or is running since revision."""
        key = (device_id, kind)
        return self._revisions[key] != revision or self._locks[key].locked()

    async def async_write_attribute(
        self,
        device_id: str,
        key: str,
        update: Callable[[Any], str],
        send: Callable[[str], Awaitable[bool]],
        error_msg: str,
    ) -> None:
        """Optimistically set an attribute to update(current) and send it.

        The change is rolled back if the write fails. Polls that overlap the
        write keep the local value.
        """
        lock_key = (device_id, key)
        async with self._locks[lock_key]:
            device_data = self.data.get(device_id)
            if not device_data:
                raise HomeAssistantError(f"Device {device_id} is not loaded")
            old = _attribute_values(device_data, key)
            value = update(device_data["attributes"].get(key))
            _set_attribute_values(
                device_data, key, dict.fromkeys(old, value) | {"attributes": value}
            )
            self._revisions[lock_key] += 1
            self.async_update_listeners()
            try:
                if not await send(value):
                    raise HomeAssistantError(error_msg)
            except Exception:
                # A poll may have replaced the device dict meanwhile
                if (current := self.data.get(device_id)) is not None:
                    _set_attribute_values(current, key, old)
                self.async_update_listeners()
                raise
            finally:
                # Polls that started during the write may have read the old value
                self._revisions[lock_key] += 1

    async def async_update_schedule(
        self,
        device_id: str,
        slot: int,
        update: Callable[[dict[str, Any]], dict[str, Any]],
        *,
        time_offset: int | None = None,
    ) -> None:
        """Apply update(schedule) optimistically and write the slot to the device.

        update runs under the device lock so it sees the latest schedule. The
        change is rolled back if the write fails.
        """
        async with self.get_schedule_lock(device_id):
            device_data = (self.data or {}).get(device_id)
            if not device_data:
                raise HomeAssistantError(f"Device {device_id} is not loaded")
            name = device_data["device_info"].get("name", device_id)
            schedule = device_data["schedules"].get(slot)
            if not schedule:
                raise HomeAssistantError(f"{name} has no schedule {slot + 1}")

            old = dict(schedule)
            changes = update(schedule)
            schedule.update(changes)
            self.async_update_listeners()
            try:
                success = await self.api.set_schedule(
                    device_id,
                    slot,
                    schedule["hour"],
                    schedule["minute"],
                    schedule["portions"],
                    schedule["enabled"],
                    suffix=schedule["suffix"],
                )
                if not success:
                    raise HomeAssistantError(
                        f"Failed to update schedule {slot + 1} on {name}"
                    )
            except Exception:
                schedule.update(old)
                self.async_update_listeners()
                raise
            self._pending_schedules[(device_id, slot)] = (time.monotonic(), dict(schedule))

            # Keep the raw plan consistent with the optimistic schedule. A
            # concurrent poll may have replaced the containing device dict.
            self._revisions[(device_id, SCHEDULE)] += 1
            if (current := self.data.get(device_id)) is not None:
                current["attributes"][f"plan{slot}"] = build_plan_value(
                    schedule["hour"],
                    schedule["minute"],
                    schedule["portions"],
                    slot,
                    schedule["enabled"],
                    schedule["suffix"],
                )
            if self.schedule_offsets is not None:
                if time_offset is not None:
                    await self.schedule_offsets.async_record_time(
                        device_id, slot, time_offset
                    )
                elif "suffix" in changes:
                    await self.schedule_offsets.async_record_weekdays(
                        device_id, slot, schedule
                    )

    def _apply_pending_schedule(
        self, device_id: str, slot: int, fetched: dict[str, Any]
    ) -> dict[str, Any]:
        """Return the written schedule if the cloud still reports an older one."""
        pending = self._pending_schedules.get((device_id, slot))
        if pending is None:
            return fetched
        written_at, expected = pending

        def plan(schedule: dict[str, Any]) -> str:
            return build_plan_value(
                schedule["hour"],
                schedule["minute"],
                schedule["portions"],
                slot,
                schedule["enabled"],
                schedule.get("suffix", ""),
            )

        if plan(fetched) == plan(expected):
            del self._pending_schedules[(device_id, slot)]
            return fetched
        if time.monotonic() - written_at > PENDING_SCHEDULE_TTL:
            _LOGGER.warning(
                "Schedule %d on %s still reads %s, not the %s written %ds ago",
                slot + 1,
                device_id,
                plan(fetched),
                plan(expected),
                PENDING_SCHEDULE_TTL,
            )
            del self._pending_schedules[(device_id, slot)]
            return fetched
        return dict(expected)

    async def async_set_schedule_days(
        self, device_id: str, slot: int, days: list[str]
    ) -> None:
        """Set the local weekdays a schedule slot runs on (SF35 weekday mask)."""

        def update(schedule: dict[str, Any]) -> dict[str, Any]:
            if not has_weekday_mask(schedule["suffix"]):
                raise HomeAssistantError(
                    f"Schedule {slot + 1} does not support weekly schedules"
                )
            offset = (
                self.schedule_offsets.offset_for_schedule(device_id, slot, schedule)
                if self.schedule_offsets is not None
                else None
            )
            return {
                "suffix": local_days_to_mask(
                    days, schedule["hour"], schedule["minute"], offset=offset
                )
            }

        await self.async_update_schedule(device_id, slot, update)
        await self.async_request_refresh()

    @staticmethod
    def _schedule_snapshot(
        device: dict[str, Any], attributes: dict[str, Any] | None
    ) -> dict[str, Any]:
        """Extract all slots from one device attributes response."""
        slot_count = get_schedule_slot_count(device, attributes)
        schedules = {}
        if attributes:
            parsed_plans = {
                slot: parse_plan_value(str(attributes.get(f"plan{slot}", "0")))
                for slot in range(slot_count)
            }
            # Empty slots on weekly models default to every day.
            empty_suffix = (
                "_1111111"
                if is_sf_model(device)
                or any(p and has_weekday_mask(p["suffix"]) for p in parsed_plans.values())
                else ""
            )
            for slot, parsed in parsed_plans.items():
                schedules[slot] = parsed or {
                    "enabled": False,
                    "hour": 8,
                    "minute": 0,
                    "portions": 1,
                    "slot": slot,
                    "suffix": empty_suffix,
                }
        return {
            "attributes": attributes or {},
            "schedules": schedules,
            "schedule_slots": slot_count,
            "schedule_attributes_available": attributes is not None,
        }

    def async_update_schedule_snapshot(
        self, device_id: str, attributes: dict[str, Any]
    ) -> None:
        """Publish a fresh schedule snapshot while holding the device lock."""
        if (device_data := self.data.get(device_id)) is not None:
            _merge_schedule_snapshot(
                device_data, self._schedule_snapshot(device_data["device_info"], attributes)
            )
            self._revisions[(device_id, SCHEDULE)] += 1
            self.async_update_listeners()

    def _dispensed_tracked(self, device_id: str) -> bool:
        """Return whether an enabled sensor needs today's dispensed portions."""
        registry = er.async_get(self.hass)
        for unique_id in (f"{device_id}_today_portions", f"{device_id}_today_food_dispensed"):
            entity_id = registry.async_get_entity_id("sensor", DOMAIN, unique_id)
            # Not registered yet on first setup: assume enabled
            if entity_id is None or not registry.async_get(entity_id).disabled:
                return True
        return False

    async def _async_update_data(self) -> dict[str, Any]:
        """Fetch data from API."""
        try:
            devices = await self.api.get_devices()

            if not devices:
                raise UpdateFailed("No devices found or API error")

            # Fetch stats for each device
            device_data = {}
            revisions: dict[str, dict[str, int]] = {}
            english = self.api.locale.lower().startswith("en")
            for device in devices:
                device_id = device.get("deviceId")
                if not device_id:
                    continue
                # Untested models may omit fields entities rely on
                device["name"] = device.get("name") or f"HGSmart {device_id}"
                device["type"] = device.get("type") or "Unknown"
                supported = is_supported_model(device)
                if not supported and device_id not in self._warned_unsupported:
                    self._warned_unsupported.add(device_id)
                    _LOGGER.warning(
                        "Device model '%s' (name: %s, id: %s) has not been tested "
                        "with this integration; treating it as a generic feeder. "
                        "Some entities may not work.",
                        device["type"],
                        device["name"],
                        device_id,
                    )
                try:
                    stats = await self.api.get_feeder_stats(device_id)
                    revisions[device_id] = {
                        kind: self._revisions[(device_id, kind)]
                        for kind in (SCHEDULE, *OPTIMISTIC_ATTRIBUTES)
                    }
                    attributes = await self.api.get_device_attributes(device_id)
                    today_events = await self.api.get_device_today_events(device_id)
                    # Portions are only parsed from English descriptions
                    events_en = today_events
                    if not english and today_events is not None:
                        events_en = (
                            await self.api.get_device_today_events(device_id, locale="en-US")
                            if self._dispensed_tracked(device_id)
                            else None
                        )
                except HGSmartAuthError:
                    raise
                except Exception:  # pylint: disable=broad-except
                    if supported:
                        raise
                    # Don't let an untested model break the supported ones
                    _LOGGER.exception(
                        "Failed to fetch data for untested model '%s' (%s); skipping",
                        device["type"],
                        device_id,
                    )
                    continue
                if not isinstance(stats, dict):
                    stats = None
                if not isinstance(attributes, dict):
                    attributes = None

                snapshot = self._schedule_snapshot(device, attributes)
                for slot, fetched in snapshot["schedules"].items():
                    schedule = self._apply_pending_schedule(device_id, slot, fetched)
                    if schedule is not fetched:
                        # Keep the raw plan in step for timezone compensation.
                        snapshot["schedules"][slot] = schedule
                        snapshot["attributes"][f"plan{slot}"] = build_plan_value(
                            schedule["hour"],
                            schedule["minute"],
                            schedule["portions"],
                            slot,
                            schedule["enabled"],
                            schedule.get("suffix", ""),
                        )

                device_data[device_id] = {
                    "device_info": device,
                    "stats": stats or {},
                    **snapshot,
                    "today_events": today_events
                    or {"events": [], "total": 0},
                    # None when unknown, so the total_increasing sensor doesn't reset
                    "today_dispensed": parse_today_dispensed(events_en["events"])
                    if events_en is not None
                    else None,
                }

            if not device_data:
                raise UpdateFailed("No usable devices found")

            # A poll may finish after a schedule write or while that write is
            # in flight. Keep the newer plans and publish the rest of the poll.
            deletions_observed = False
            offsets = self.schedule_offsets
            for device_id, polled in device_data.items():
                current = (self.data or {}).get(device_id)
                started = revisions[device_id]
                if current is not None and self._written_since(
                    device_id, SCHEDULE, started[SCHEDULE]
                ):
                    _merge_schedule_snapshot(polled, current)
                elif offsets is not None and polled["schedule_attributes_available"]:
                    deletions_observed |= offsets.observe_schedule_deletions(
                        device_id, polled["attributes"]
                    )
                if current is None:
                    continue
                for key in OPTIMISTIC_ATTRIBUTES:
                    if self._written_since(device_id, key, started[key]):
                        _set_attribute_values(polled, key, _attribute_values(current, key))

            if offsets is not None and deletions_observed:
                self.hass.async_create_task(
                    offsets.async_save(), "save deleted HGSmart schedule references"
                )
            return device_data

        except HGSmartAuthError as err:
            raise ConfigEntryAuthFailed("Authentication failed, please reauthenticate") from err
        except UpdateFailed:
            raise
        except Exception as err:
            raise UpdateFailed(f"Error communicating with API: {err}") from err


@dataclass
class HGSmartRuntimeData:
    """Objects shared by a config entry's platforms and services."""

    api: HGSmartApiClient
    coordinator: HGSmartDataUpdateCoordinator
    # Options the entry was set up with, to tell option changes from token saves
    options: dict[str, Any]
    # Portions the feed button dispenses, set by the number entity, per device
    manual_feed_portions: dict[str, int] = field(default_factory=dict)
    grams_per_portion: dict[str, float] = field(default_factory=dict)
    lid_prefs: dict[str, dict[str, Any]] = field(default_factory=dict)
    voice_upload_locks: dict[str, asyncio.Lock] = field(default_factory=dict)


type HGSmartConfigEntry = ConfigEntry[HGSmartRuntimeData]
