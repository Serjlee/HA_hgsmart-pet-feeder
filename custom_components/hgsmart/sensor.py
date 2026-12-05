"""Sensor platform for HGSmart Pet Feeder."""
from collections.abc import Callable
from datetime import datetime, timedelta
import logging
from typing import Any

from homeassistant.components.sensor import (
    RestoreSensor,
    SensorDeviceClass,
    SensorEntity,
    SensorStateClass,
)
from homeassistant.const import EVENT_HOMEASSISTANT_STOP, PERCENTAGE, UnitOfMass, UnitOfTime
from homeassistant.core import Event, HomeAssistant, callback
from homeassistant.helpers.entity_platform import AddEntitiesCallback
from homeassistant.helpers.event import async_track_point_in_utc_time
from homeassistant.helpers.update_coordinator import CoordinatorEntity
from homeassistant.util import dt as dt_util

from .const import DEFAULT_GRAMS_PER_PORTION
from .coordinator import (
    HGSmartConfigEntry,
    HGSmartDataUpdateCoordinator,
    HGSmartRuntimeData,
)
from .helpers import (
    get_device_info,
    has_weekday_mask,
    is_sf_model,
    parse_auto_feed_frame,
    parse_batinfo,
    parse_eattime,
    parse_manual_feed_frame,
)

_LOGGER = logging.getLogger(__name__)


async def async_setup_entry(
    hass: HomeAssistant,
    entry: HGSmartConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    """Set up HGSmart sensors."""
    coordinator = entry.runtime_data.coordinator

    entities = []
    for device_id, device_data in coordinator.data.items():
        device_info = device_data["device_info"]
        entities.append(HGSmartNextScheduledFeedSensor(coordinator, device_id, device_info))
        
        # SF feeders have no food level: "remaining" is the S-series refill
        # estimate, which their app doesn't offer, so it would always read 0
        if not is_sf_model(device_info):
            entities.append(
                HGSmartFoodRemainingSensor(coordinator, device_id, device_info)
            )
        
        # Add desiccant expiry sensor
        entities.append(
            HGSmartDesiccantExpirySensor(coordinator, device_id, device_info)
        )
        
        # Add battery level sensor
        entities.append(
            HGSmartBatteryLevelSensor(coordinator, device_id, device_info)
        )

        model = str(device_info.get("type", "")).upper()
        # SF-series (RFID) feeders report their single bowl as type "0"
        single_bowl_type = "0" if model.startswith("SF") else "1"
        if model.startswith("S"):
            model = model[1:]
        hopper_type = model[0] if len(model) >= 1 else "1"
        has_two_bowls = model.endswith("D")

        # Add eating stats sensors based on hopper type and bowl count
        if hopper_type != "2":
            if has_two_bowls:
                entities.append(
                    HGSmartEatingCountSensor(coordinator, device_id, device_info, "Left", "1")
                )
                entities.append(
                    HGSmartEatingDurationSensor(coordinator, device_id, device_info, "Left", "1")
                )
                entities.append(
                    HGSmartEatingCountSensor(coordinator, device_id, device_info, "Right", "2")
                )
                entities.append(
                    HGSmartEatingDurationSensor(coordinator, device_id, device_info, "Right", "2")
                )
            else:
                entities.append(
                    HGSmartEatingCountSensor(coordinator, device_id, device_info, None, single_bowl_type)
                )
                entities.append(
                    HGSmartEatingDurationSensor(coordinator, device_id, device_info, None, single_bowl_type)
                )

        # SF35 last meal / last feed sensors (absent on S-series)
        attributes = device_data.get("attributes") or {}
        if "eattime" in attributes:
            entities.append(HGSmartLastMealSensor(coordinator, device_id, device_info))
        if "autofoodframe" in attributes:
            entities.append(HGSmartLastScheduledFeedSensor(coordinator, device_id, device_info))
        if "userfoodframe" in attributes:
            entities.append(HGSmartLastManualFeedSensor(coordinator, device_id, device_info))

        # Add today's events sensor
        entities.append(
            HGSmartTodayEventsSensor(coordinator, device_id, device_info)
        )
        # Daily dispensed portions and estimated food weight
        entities.append(
            HGSmartTodayPortionsSensor(coordinator, device_id, device_info)
        )
        entities.append(
            HGSmartTodayFoodDispensedSensor(coordinator, entry.runtime_data, device_id, device_info)
        )

    async_add_entities(entities)


class HGSmartSensorBase(CoordinatorEntity, SensorEntity):
    """Base class for HGSmart sensors."""

    def __init__(
        self,
        coordinator: HGSmartDataUpdateCoordinator,
        device_id: str,
        device_info: dict[str, Any],
    ) -> None:
        """Initialize the sensor."""
        super().__init__(coordinator)
        self.device_id = device_id
        self._device_info = device_info
        self._attr_device_info = get_device_info(device_id, device_info)

    @property
    def available(self) -> bool:
        """Return if entity is available."""
        return (
            self.coordinator.last_update_success
            and self.device_id in self.coordinator.data
        )


class HGSmartNextScheduledFeedSensor(HGSmartSensorBase):
    """Timestamp of the next distribution programmed on the feeder."""

    _attr_device_class = SensorDeviceClass.TIMESTAMP
    _attr_has_entity_name = True
    _attr_icon = "mdi:calendar-clock"
    _attr_translation_key = "next_scheduled_feed"
    _attr_native_value: datetime | None = None
    _cancel_timer: Callable[[], None] | None = None

    def __init__(
        self,
        coordinator: HGSmartDataUpdateCoordinator,
        device_id: str,
        device_info: dict[str, Any],
    ) -> None:
        """Initialize the sensor."""
        super().__init__(coordinator, device_id, device_info)
        self._attr_unique_id = f"{device_id}_next_scheduled_feed"

    @property
    def available(self) -> bool:
        """Distinguish a missing schedule snapshot from an empty one."""
        return super().available and self.coordinator.data[self.device_id][
            "schedule_attributes_available"
        ]

    async def async_added_to_hass(self) -> None:
        """Calculate the first occurrence and clean up its timer on unload."""
        await super().async_added_to_hass()
        self.async_on_remove(self._cancel_next_update)
        self.async_on_remove(
            self.hass.bus.async_listen_once(EVENT_HOMEASSISTANT_STOP, self._cancel_next_update)
        )
        self._update_next_feed(dt_util.utcnow())

    @callback
    def _handle_coordinator_update(self) -> None:
        self._update_next_feed(dt_util.utcnow())
        super()._handle_coordinator_update()

    @callback
    def _cancel_next_update(self, _event: Event | None = None) -> None:
        if self._cancel_timer is not None:
            self._cancel_timer()
            self._cancel_timer = None

    @callback
    def _handle_scheduled_feed(self, when: datetime) -> None:
        self._cancel_timer = None
        self._update_next_feed(max(when, dt_util.utcnow()))
        self.async_write_ha_state()

    @callback
    def _update_next_feed(self, now: datetime) -> None:
        self._cancel_next_update()
        self._attr_native_value = None
        if not self.available:
            return

        # Both the programmed time and the SF35 weekday mask use UTC.
        for schedule in self.coordinator.data[self.device_id]["schedules"].values():
            if not schedule["enabled"] or schedule["portions"] <= 0:
                continue
            when = now.replace(
                hour=schedule["hour"], minute=schedule["minute"], second=0, microsecond=0
            )
            if when <= now:
                when += timedelta(days=1)
            suffix = schedule["suffix"]
            if has_weekday_mask(suffix):
                for days in range(7):
                    if suffix[1 + (when.weekday() + days) % 7] == "1":
                        when += timedelta(days=days)
                        break
                else:
                    continue
            if self._attr_native_value is None or when < self._attr_native_value:
                self._attr_native_value = when

        if self._attr_native_value is not None and not self.hass.is_stopping:
            self._cancel_timer = async_track_point_in_utc_time(
                self.hass, self._handle_scheduled_feed, self._attr_native_value
            )


class HGSmartFoodRemainingSensor(HGSmartSensorBase):
    """Sensor for food remaining percentage."""

    def __init__(
        self,
        coordinator: HGSmartDataUpdateCoordinator,
        device_id: str,
        device_info: dict[str, Any],
    ) -> None:
        """Initialize the sensor."""
        super().__init__(coordinator, device_id, device_info)
        self._attr_unique_id = f"{device_id}_food_remaining"
        self._attr_name = f"{device_info['name']} Food Remaining"
        self._attr_native_unit_of_measurement = PERCENTAGE
        self._attr_state_class = SensorStateClass.MEASUREMENT
        self._attr_icon = "mdi:bowl"

    @property
    def native_value(self) -> int | None:
        """Return the state of the sensor."""
        device_data = self.coordinator.data.get(self.device_id)
        if device_data and device_data.get("stats"):
            remaining = device_data["stats"].get("remaining")
            if remaining is not None:
                return int(remaining)
        return None


class HGSmartDesiccantExpirySensor(HGSmartSensorBase):
    """Sensor for desiccant expiration in days."""

    def __init__(
        self,
        coordinator: HGSmartDataUpdateCoordinator,
        device_id: str,
        device_info: dict[str, Any],
    ) -> None:
        """Initialize the sensor."""
        super().__init__(coordinator, device_id, device_info)
        self._attr_unique_id = f"{device_id}_desiccant_expiry"
        self._attr_name = f"{device_info['name']} Desiccant Expiry"
        self._attr_native_unit_of_measurement = UnitOfTime.DAYS
        self._attr_state_class = SensorStateClass.MEASUREMENT
        self._attr_icon = "mdi:air-filter"

    @property
    def native_value(self) -> int | None:
        """Return the state of the sensor."""
        device_data = self.coordinator.data.get(self.device_id)
        if device_data and device_data.get("stats"):
            desiccant = device_data["stats"].get("desiccantExpire")
            if desiccant is not None:
                return int(desiccant)
        return None


class HGSmartBatteryLevelSensor(HGSmartSensorBase):
    """Sensor for backup battery level percentage."""

    def __init__(
        self,
        coordinator: HGSmartDataUpdateCoordinator,
        device_id: str,
        device_info: dict[str, Any],
    ) -> None:
        """Initialize the sensor."""
        super().__init__(coordinator, device_id, device_info)
        self._attr_unique_id = f"{device_id}_battery_level"
        self._attr_name = f"{device_info['name']} Battery"
        self._attr_device_class = SensorDeviceClass.BATTERY
        self._attr_native_unit_of_measurement = PERCENTAGE
        self._attr_state_class = SensorStateClass.MEASUREMENT

    @property
    def native_value(self) -> int | None:
        """Return the state of the sensor."""
        device_data = self.coordinator.data.get(self.device_id)
        if device_data and device_data.get("attributes"):
            electric = device_data["attributes"].get("electric")
            if electric is not None:
                try:
                    return int(electric)
                except ValueError:
                    return None
            # SF35 reports the level inside "batinfo" instead
            batinfo = parse_batinfo(device_data["attributes"])
            if batinfo:
                return batinfo["level"]
        return None


class HGSmartEatingCountSensor(HGSmartSensorBase):
    """Sensor for eating count."""

    def __init__(
        self,
        coordinator: HGSmartDataUpdateCoordinator,
        device_id: str,
        device_info: dict[str, Any],
        bowl_side: str | None,
        bowl_type: str,
    ) -> None:
        """Initialize the sensor."""
        super().__init__(coordinator, device_id, device_info)
        self.bowl_type = bowl_type
        if bowl_side:
            self._attr_unique_id = f"{device_id}_{bowl_side.lower()}_eating_count"
            self._attr_name = f"{device_info['name']} {bowl_side} Bowl Eating Count"
        else:
            self._attr_unique_id = f"{device_id}_eating_count"
            self._attr_name = f"{device_info['name']} Eating Count"
        self._attr_state_class = SensorStateClass.TOTAL_INCREASING
        self._attr_icon = "mdi:counter"

    @property
    def native_value(self) -> int | None:
        """Return the state of the sensor."""
        device_data = self.coordinator.data.get(self.device_id)
        if device_data and device_data.get("stats"):
            eating = device_data["stats"].get("eating")
            if isinstance(eating, list):
                for item in eating:
                    if isinstance(item, dict) and item.get("type") == self.bowl_type:
                        time_val = item.get("time")
                        return int(time_val) if time_val is not None else None
        return None


class HGSmartEatingDurationSensor(HGSmartSensorBase):
    """Total eating duration (seconds) for one bowl from feeder summary.

    Data comes from ``GET /app/device/feeder/summary/{deviceId}`` (API
    ``get_feeder_stats``). The coordinator stores the response ``data`` object as
    ``stats``; this sensor uses ``stats["eating"]``, matches ``type`` to
    ``bowl_type`` (``"1"`` left, ``"2"`` right), and reads ``duration`` in seconds.
    """

    def __init__(
        self,
        coordinator: HGSmartDataUpdateCoordinator,
        device_id: str,
        device_info: dict[str, Any],
        bowl_side: str | None,
        bowl_type: str,
    ) -> None:
        """Initialize the sensor."""
        super().__init__(coordinator, device_id, device_info)
        self.bowl_type = bowl_type
        if bowl_side:
            self._attr_unique_id = f"{device_id}_{bowl_side.lower()}_eating_duration"
            self._attr_name = f"{device_info['name']} {bowl_side} Bowl Eating Duration"
        else:
            self._attr_unique_id = f"{device_id}_eating_duration"
            self._attr_name = f"{device_info['name']} Eating Duration"
        self._attr_device_class = SensorDeviceClass.DURATION
        self._attr_native_unit_of_measurement = UnitOfTime.SECONDS
        # SF35 summary reports average meal duration, which can decrease mid-day
        self._attr_state_class = (
            SensorStateClass.MEASUREMENT
            if is_sf_model(device_info)
            else SensorStateClass.TOTAL_INCREASING
        )

    @property
    def native_value(self) -> int | None:
        """Return cumulative eating duration for this bowl (seconds)."""
        device_data = self.coordinator.data.get(self.device_id)
        if not device_data:
            return None
        stats = device_data.get("stats")
        if not isinstance(stats, dict):
            return None
        eating = stats.get("eating")
        if not isinstance(eating, list):
            return None
        for item in eating:
            if not isinstance(item, dict):
                continue
            if str(item.get("type")) != str(self.bowl_type):
                continue
            duration_val = item.get("duration")
            if duration_val is None:
                return None
            try:
                return int(duration_val)
            except (TypeError, ValueError):
                return None
        return None


class HGSmartTodayEventsSensor(HGSmartSensorBase):
    """Sensor for today's device activity log (eating and feeding events)."""

    def __init__(
        self,
        coordinator: HGSmartDataUpdateCoordinator,
        device_id: str,
        device_info: dict[str, Any],
    ) -> None:
        """Initialize the sensor."""
        super().__init__(coordinator, device_id, device_info)
        self._attr_unique_id = f"{device_id}_today_events"
        self._attr_name = f"{device_info['name']} Today's Events"
        self._attr_state_class = SensorStateClass.MEASUREMENT
        self._attr_icon = "mdi:calendar-today"

    @property
    def native_value(self) -> int | None:
        """Return the number of events today."""
        device_data = self.coordinator.data.get(self.device_id)
        if not device_data:
            return None
        payload = device_data.get("today_events") or {}
        events = payload.get("events")
        
        if not isinstance(events, list):
            return None

        model = str(self._device_info.get("type", "")).upper()
        if model.startswith("S"):
            model = model[1:]
        hopper_type = model[0] if len(model) >= 1 else "1"

        if hopper_type == "2":
            return sum(1 for e in events if isinstance(e, dict) and e.get("event") == "1_1")
        return sum(1 for e in events if isinstance(e, dict) and e.get("event") != "1_1")

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        """Return parsed events (newest first) and latest entry for templates."""
        device_data = self.coordinator.data.get(self.device_id)
        if not device_data:
            return {"events": []}
        payload = device_data.get("today_events") or {}
        events = payload.get("events")
        if not isinstance(events, list):
            events = []
        attrs: dict[str, Any] = {"events": events}
        if events:
            first = events[0]
            if isinstance(first, dict):
                attrs["last_event_time"] = first.get("createTime")
                attrs["last_event_desc"] = first.get("eventDesc")
                attrs["last_event_code"] = first.get("event")
        return attrs


class _HGSmartAttributeSensor(HGSmartSensorBase):
    """Base for sensors parsed from one attribute of the payload."""

    _attribute: str
    _parser: Any

    def __init__(self, coordinator, device_id, device_info, key: str, name: str) -> None:
        """Initialize the sensor."""
        super().__init__(coordinator, device_id, device_info)
        self._attr_unique_id = f"{device_id}_{key}"
        self._attr_name = f"{device_info['name']} {name}"

    def _parsed(self) -> dict[str, Any] | None:
        device_data = self.coordinator.data.get(self.device_id) or {}
        attributes = device_data.get("attributes") or {}
        return type(self)._parser(attributes.get(self._attribute))


class HGSmartLastMealSensor(_HGSmartAttributeSensor):
    """How long the pet ate at its last visit (SF35 ``eattime``)."""

    _attribute = "eattime"
    _parser = staticmethod(parse_eattime)
    _attr_device_class = SensorDeviceClass.DURATION
    _attr_native_unit_of_measurement = UnitOfTime.SECONDS
    _attr_icon = "mdi:food-drumstick"

    def __init__(self, coordinator, device_id, device_info) -> None:
        """Initialize the sensor."""
        super().__init__(coordinator, device_id, device_info, "last_meal_duration", "Last Meal Duration")

    @property
    def native_value(self) -> int | None:
        """Return the seconds of the last meal."""
        parsed = self._parsed()
        return parsed["seconds"] if parsed else None

    @property
    def extra_state_attributes(self) -> dict[str, Any] | None:
        """Return the tag id reported with the meal."""
        parsed = self._parsed()
        return {"rfid_tag": parsed["tag"]} if parsed else None


class _HGSmartFeedTimeSensor(_HGSmartAttributeSensor, RestoreSensor):
    """Timestamp of the last feed from a frame that only reports a time of day.

    The frame keeps its value until the next feed, so the date is fixed when
    the value changes, instead of being guessed again on every update (which
    would move a feed from yesterday to today once its time of day passes).
    """

    _attr_device_class = SensorDeviceClass.TIMESTAMP
    _raw: str | None = None
    _time: datetime | None = None

    async def async_added_to_hass(self) -> None:
        """Restore the date of a feed seen before the restart."""
        await super().async_added_to_hass()
        parsed = self._parsed()
        last = await self.async_get_last_sensor_data()
        restored = last.native_value if last else None
        if (
            parsed is not None
            and isinstance(restored, datetime)
            and restored <= dt_util.utcnow()
            and (restored.hour, restored.minute)
            == (parsed["time"].hour, parsed["time"].minute)
        ):
            self._raw = self._raw_value()
            self._time = dt_util.as_utc(restored)
        self._update_time()

    def _handle_coordinator_update(self) -> None:
        self._update_time()
        super()._handle_coordinator_update()

    def _raw_value(self) -> str:
        device_data = self.coordinator.data.get(self.device_id) or {}
        attributes = device_data.get("attributes") or {}
        return str(attributes.get(self._attribute) or "").strip()

    def _update_time(self) -> None:
        parsed = self._parsed()
        if parsed is None:
            self._raw = self._time = None
            return
        raw = self._raw_value()
        latest = parsed["time"]  # most recent past occurrence of the time of day
        if raw != self._raw or self._time is None:
            self._raw, self._time = raw, latest
        elif latest > self._time and self._repeats_on(parsed, latest):
            self._time = latest

    def _repeats_on(self, parsed: dict[str, Any], when: datetime) -> bool:
        """Return whether an unchanged frame means another feed at ``when``."""
        return False

    @property
    def native_value(self) -> datetime | None:
        """Return the time of the last feed."""
        return self._time


class HGSmartLastScheduledFeedSensor(_HGSmartFeedTimeSensor):
    """When the last scheduled meal was dispensed (``autofoodframe``)."""

    _attribute = "autofoodframe"
    _parser = staticmethod(parse_auto_feed_frame)
    _attr_icon = "mdi:calendar-clock"

    def __init__(self, coordinator, device_id, device_info) -> None:
        """Initialize the sensor."""
        super().__init__(coordinator, device_id, device_info, "last_scheduled_feed", "Last Scheduled Feed")

    def _schedule(self, parsed: dict[str, Any]) -> dict[str, Any] | None:
        """Return the schedule the feed came from.

        S25D frames carry no slot, so pick the schedule set to that time of
        day, preferring an enabled one.
        """
        device_data = self.coordinator.data.get(self.device_id) or {}
        schedules = device_data.get("schedules") or {}
        if parsed["slot"] is not None:
            return schedules.get(parsed["slot"])
        time = parsed["time"]
        matches = [
            s
            for s in schedules.values()
            if s and (s.get("hour"), s.get("minute")) == (time.hour, time.minute)
        ]
        return max(matches, key=lambda s: bool(s.get("enabled")), default=None)

    def _repeats_on(self, parsed: dict[str, Any], when: datetime) -> bool:
        """A daily schedule reports the same frame each day it runs."""
        schedule = self._schedule(parsed)
        if not schedule or not schedule.get("enabled"):
            return False
        suffix = schedule.get("suffix", "")
        # The weekday mask is in UTC days, Monday first
        return not has_weekday_mask(suffix) or suffix[1 + when.weekday()] == "1"

    @property
    def extra_state_attributes(self) -> dict[str, Any] | None:
        """Return portions and the schedule it came from (1-based)."""
        parsed = self._parsed()
        if not parsed:
            return None
        attrs: dict[str, Any] = {"portions": parsed["portions"]}
        schedule = self._schedule(parsed)
        slot = parsed["slot"] if parsed["slot"] is not None else (schedule or {}).get("slot")
        if slot is not None:
            attrs["schedule"] = slot + 1
        return attrs


class HGSmartLastManualFeedSensor(_HGSmartFeedTimeSensor):
    """When food was last dispensed manually (SF35 ``userfoodframe``)."""

    _attribute = "userfoodframe"
    _parser = staticmethod(parse_manual_feed_frame)
    _attr_icon = "mdi:hand-pointing-down"

    def __init__(self, coordinator, device_id, device_info) -> None:
        """Initialize the sensor."""
        super().__init__(coordinator, device_id, device_info, "last_manual_feed", "Last Manual Feed")

    @property
    def extra_state_attributes(self) -> dict[str, Any] | None:
        """Return portions and the raw source code."""
        parsed = self._parsed()
        if not parsed:
            return None
        return {"portions": parsed["portions"], "source": parsed["source"]}


class HGSmartTodayPortionsSensor(HGSmartSensorBase):
    """Total portions dispensed today from scheduled and manual feeds."""

    def __init__(
        self,
        coordinator: HGSmartDataUpdateCoordinator,
        device_id: str,
        device_info: dict[str, Any],
    ) -> None:
        """Initialize the sensor."""
        super().__init__(coordinator, device_id, device_info)
        self._attr_unique_id = f"{device_id}_today_portions"
        self._attr_name = f"{device_info['name']} Today's Dispensed Portions"
        self._attr_state_class = SensorStateClass.TOTAL_INCREASING
        self._attr_icon = "mdi:bowl-mix"

    def _dispensed(self) -> dict[str, Any] | None:
        return (self.coordinator.data.get(self.device_id) or {}).get("today_dispensed")

    @property
    def native_value(self) -> int | None:
        """Return total portions dispensed today."""
        data = self._dispensed()
        return data["total_portions"] if data is not None else None

    @property
    def extra_state_attributes(self) -> dict[str, Any] | None:
        """Return scheduled vs. manual portion breakdown."""
        data = self._dispensed()
        if data is None:
            return None
        return {
            "scheduled_portions": data["scheduled_portions"],
            "manual_portions": data["manual_portions"],
            "feed_count": data["feed_count"],
            "last_feed_time": data["last_feed_time"],
            "last_feed_portions": data["last_feed_portions"],
        }


class HGSmartTodayFoodDispensedSensor(HGSmartSensorBase):
    """Estimated grams of food dispensed today (portions * grams_per_portion)."""

    _attr_device_class = SensorDeviceClass.WEIGHT
    _attr_native_unit_of_measurement = UnitOfMass.GRAMS
    _attr_state_class = SensorStateClass.MEASUREMENT
    _attr_entity_registry_enabled_default = False

    def __init__(
        self,
        coordinator: HGSmartDataUpdateCoordinator,
        runtime_data: HGSmartRuntimeData,
        device_id: str,
        device_info: dict[str, Any],
    ) -> None:
        """Initialize the sensor."""
        super().__init__(coordinator, device_id, device_info)
        self.runtime_data = runtime_data
        self._attr_unique_id = f"{device_id}_today_food_dispensed"
        self._attr_name = f"{device_info['name']} Today's Food Dispensed"
        self._attr_icon = "mdi:weight-gram"

    @property
    def native_value(self) -> float | None:
        """Return total grams dispensed today."""
        data = (self.coordinator.data.get(self.device_id) or {}).get("today_dispensed")
        if data is None:
            return None
        portions = data["total_portions"]
        grams = self.runtime_data.grams_per_portion.get(
            self.device_id, DEFAULT_GRAMS_PER_PORTION
        )
        return round(portions * grams, 1)
