"""Number platform for HGSmart Pet Feeder."""
import logging
from typing import Any

from homeassistant.components.number import NumberEntity, NumberMode
from homeassistant.const import PERCENTAGE, EntityCategory, UnitOfMass, UnitOfTime
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.entity_platform import AddEntitiesCallback
from homeassistant.helpers.restore_state import RestoreEntity
from homeassistant.helpers.update_coordinator import CoordinatorEntity

from .api import HGSmartApiClient
from .const import (
    ATTR_CAPMODE,
    ATTR_CHOOSEVOICE,
    DEFAULT_GRAMS_PER_PORTION,
    LID_SPEED_FAST,
    MAX_PORTIONS,
    MIN_PORTIONS,
    SF_MAX_LID_CLOSE_DELAY,
    SF_MAX_VOICE_PLAY_COUNT,
    SF_MIN_LID_CLOSE_DELAY,
)
from .coordinator import HGSmartConfigEntry, HGSmartDataUpdateCoordinator
from .helpers import (
    build_capmode,
    get_device_info,
    get_max_manual_portions,
    get_max_schedule_portions,
    is_sf_model,
    parse_capmode,
)

_LOGGER = logging.getLogger(__name__)


async def async_setup_entry(
    hass: HomeAssistant,
    entry: HGSmartConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    """Set up HGSmart number entities."""
    coordinator = entry.runtime_data.coordinator
    api = entry.runtime_data.api

    entities = []
    for device_id, device_data in coordinator.data.items():
        device_info = device_data["device_info"]
        attributes = device_data.get("attributes") or {}

        # Add manual feed portions entity
        entities.append(
            HGSmartManualFeedPortions(
                coordinator, device_id, device_info,
                entry.runtime_data.manual_feed_portions,
            )
        )

        # Local kibble weight calibration per portion
        entities.append(
            HGSmartGramsPerPortionNumber(
                coordinator, device_id, device_info,
                entry.runtime_data.grams_per_portion,
            )
        )

        # Add food remaining percentage entity (not on SF feeders, see sensor.py)
        if not is_sf_model(device_info):
            entities.append(
                HGSmartFoodRemainingNumber(coordinator, api, device_id, device_info)
            )

        # SF35 lid close delay (capmode)
        if ATTR_CAPMODE in attributes:
            entities.append(
                HGSmartLidCloseDelayNumber(
                    coordinator, api, device_id, device_info,
                    entry.runtime_data.lid_prefs,
                )
            )

        # SF35 meal-call play count (0=mute, 1-3)
        if is_sf_model(device_info) and ATTR_CHOOSEVOICE in attributes:
            entities.append(
                HGSmartMealCallPlayCountNumber(coordinator, api, device_id, device_info)
            )

        # Add schedule portions entities for each slot
        for slot in range(device_data["schedule_slots"]):
            entities.append(
                HGSmartSchedulePortions(coordinator, api, device_id, device_info, slot)
            )

    async_add_entities(entities)


class HGSmartManualFeedPortions(CoordinatorEntity, RestoreEntity, NumberEntity):
    """Number entity for manual feed portions."""

    def __init__(
        self,
        coordinator: HGSmartDataUpdateCoordinator,
        device_id: str,
        device_info: dict[str, Any],
        manual_feed_portions: dict[str, int],
    ) -> None:
        """Initialize the number entity."""
        super().__init__(coordinator)
        self._manual_feed_portions = manual_feed_portions
        self.device_id = device_id
        self._attr_unique_id = f"{device_id}_manual_feed_portions"
        self._attr_name = f"{device_info['name']} Manual Feed Portions"
        self._attr_icon = "mdi:food"
        self._attr_native_min_value = MIN_PORTIONS
        self._attr_native_max_value = get_max_manual_portions(device_info)
        self._attr_native_step = 1
        self._attr_mode = NumberMode.BOX
        self._attr_device_info = get_device_info(device_id, device_info)
        self._native_value = 1  # Default value

    async def async_added_to_hass(self) -> None:
        """Restore previous state when entity is added to hass."""
        await super().async_added_to_hass()

        if (last_state := await self.async_get_last_state()) is not None:
            if last_state.state not in (None, "unknown", "unavailable"):
                try:
                    self._native_value = int(float(last_state.state))
                except (ValueError, TypeError):
                    self._native_value = 1

        max_portions = int(self._attr_native_max_value)
        self._native_value = max(MIN_PORTIONS, min(self._native_value, max_portions))
        self._manual_feed_portions[self.device_id] = self._native_value

    @property
    def native_value(self) -> int:
        """Return the portions value."""
        return self._native_value

    async def async_set_native_value(self, value: float) -> None:
        """Set the portions value."""
        self._native_value = int(value)
        self._manual_feed_portions[self.device_id] = self._native_value
        self.async_write_ha_state()

    @property
    def available(self) -> bool:
        """Return if entity is available."""
        return (
            self.coordinator.last_update_success
            and self.device_id in self.coordinator.data
        )


class HGSmartFoodRemainingNumber(CoordinatorEntity, NumberEntity):
    """Number entity for setting food remaining percentage."""

    def __init__(
        self,
        coordinator: HGSmartDataUpdateCoordinator,
        api: HGSmartApiClient,
        device_id: str,
        device_info: dict[str, Any],
    ) -> None:
        """Initialize the number entity."""
        super().__init__(coordinator)
        self.api = api
        self.device_id = device_id
        self._attr_unique_id = f"{device_id}_set_food_remaining"
        self._attr_name = f"{device_info['name']} Set Food Remaining"
        self._attr_icon = "mdi:bowl"
        self._attr_native_min_value = 0
        self._attr_native_max_value = 100
        self._attr_native_step = 1
        self._attr_native_unit_of_measurement = PERCENTAGE
        self._attr_mode = NumberMode.SLIDER
        self._attr_device_info = get_device_info(device_id, device_info)

    @property
    def native_value(self) -> int | None:
        """Return the current food remaining percentage from sensor."""
        device_data = self.coordinator.data.get(self.device_id)
        if device_data and device_data.get("stats"):
            remaining = device_data["stats"].get("remaining")
            if remaining is not None:
                return int(remaining)
        return None

    async def async_set_native_value(self, value: float) -> None:
        """Set the food remaining percentage."""
        percentage = int(value)
        _LOGGER.info("Setting food remaining to %d%% for device %s", percentage, self.device_id)
        success = await self.api.set_food_remaining(self.device_id, percentage)

        if success:
            _LOGGER.info("Food remaining updated successfully")
            # Request coordinator refresh to update the sensor
            await self.coordinator.async_request_refresh()
        else:
            _LOGGER.error("Failed to update food remaining")
            raise HomeAssistantError("Failed to update food remaining percentage")

    @property
    def available(self) -> bool:
        """Return if entity is available."""
        return (
            self.coordinator.last_update_success
            and self.device_id in self.coordinator.data
        )


class HGSmartSchedulePortions(CoordinatorEntity, NumberEntity):
    """Number entity for schedule portions per slot."""

    def __init__(
        self,
        coordinator: HGSmartDataUpdateCoordinator,
        api: HGSmartApiClient,
        device_id: str,
        device_info: dict[str, Any],
        slot: int,
    ) -> None:
        """Initialize the number entity."""
        super().__init__(coordinator)
        self.api = api
        self.device_id = device_id
        self.slot = slot
        self._attr_unique_id = f"{device_id}_schedule_{slot}_portions"
        self._attr_name = f"{device_info['name']} Schedule {slot + 1} Portions"
        self._attr_icon = "mdi:food"
        self._attr_native_min_value = MIN_PORTIONS
        self._attr_native_max_value = get_max_schedule_portions(device_info)
        self._attr_native_step = 1
        self._attr_mode = NumberMode.BOX
        self._attr_device_info = get_device_info(device_id, device_info)

    @property
    def native_value(self) -> int | None:
        """Return the current portions value."""
        device_data = self.coordinator.data.get(self.device_id)
        if device_data and device_data.get("schedules"):
            schedule = device_data["schedules"].get(self.slot)
            if schedule:
                return schedule.get("portions", 1)
        return 1

    async def async_set_native_value(self, value: float) -> None:
        """Set the portions value."""
        await self.coordinator.async_update_schedule(
            self.device_id, self.slot, lambda _: {"portions": int(value)}
        )
        await self.coordinator.async_request_refresh()

    @property
    def available(self) -> bool:
        """Return if entity is available."""
        return (
            self.coordinator.last_update_success
            and self.device_id in self.coordinator.data
        )



class HGSmartGramsPerPortionNumber(CoordinatorEntity, RestoreEntity, NumberEntity):
    """Config number entity storing kibble grams per portion locally in HA."""

    _attr_entity_category = EntityCategory.CONFIG

    def __init__(
        self,
        coordinator: HGSmartDataUpdateCoordinator,
        device_id: str,
        device_info: dict[str, Any],
        grams_per_portion: dict[str, float],
    ) -> None:
        """Initialize the number entity."""
        super().__init__(coordinator)
        self._grams_per_portion = grams_per_portion
        self.device_id = device_id
        self._attr_unique_id = f"{device_id}_grams_per_portion"
        self._attr_name = f"{device_info['name']} Grams per Portion"
        self._attr_icon = "mdi:scale"
        self._attr_native_min_value = 0.1
        self._attr_native_max_value = 100.0
        self._attr_native_step = 0.1
        self._attr_native_unit_of_measurement = UnitOfMass.GRAMS
        self._attr_mode = NumberMode.BOX
        self._attr_device_info = get_device_info(device_id, device_info)
        self._native_value = DEFAULT_GRAMS_PER_PORTION

    async def async_added_to_hass(self) -> None:
        """Restore previous grams-per-portion calibration."""
        await super().async_added_to_hass()
        if (last_state := await self.async_get_last_state()) is not None:
            if last_state.state not in (None, "unknown", "unavailable"):
                try:
                    restored = round(float(last_state.state), 1)
                    if 0.1 <= restored <= 100.0:
                        self._native_value = restored
                except (ValueError, TypeError):
                    pass
        self._grams_per_portion[self.device_id] = self._native_value
        self.coordinator.async_update_listeners()

    @property
    def native_value(self) -> float:
        """Return the configured grams per portion."""
        return self._native_value

    async def async_set_native_value(self, value: float) -> None:
        """Store new grams per portion and refresh dependent weight sensors."""
        self._native_value = round(float(value), 1)
        self._grams_per_portion[self.device_id] = self._native_value
        self.async_write_ha_state()
        self.coordinator.async_update_listeners()

    @property
    def available(self) -> bool:
        """Return if entity is available."""
        return (
            self.coordinator.last_update_success
            and self.device_id in self.coordinator.data
        )


class HGSmartLidCloseDelayNumber(CoordinatorEntity, NumberEntity):
    """Number entity for SF35 lid close delay (1-15 seconds)."""

    _attr_entity_category = EntityCategory.CONFIG

    def __init__(
        self,
        coordinator: HGSmartDataUpdateCoordinator,
        api: HGSmartApiClient,
        device_id: str,
        device_info: dict[str, Any],
        lid_prefs: dict[str, dict[str, Any]],
    ) -> None:
        """Initialize the number entity."""
        super().__init__(coordinator)
        self._lid_prefs = lid_prefs
        self.api = api
        self.device_id = device_id
        self._attr_unique_id = f"{device_id}_lid_close_delay"
        self._attr_name = f"{device_info['name']} Lid Close Delay"
        self._attr_icon = "mdi:timer-outline"
        self._attr_native_min_value = SF_MIN_LID_CLOSE_DELAY
        self._attr_native_max_value = SF_MAX_LID_CLOSE_DELAY
        self._attr_native_step = 1
        self._attr_native_unit_of_measurement = UnitOfTime.SECONDS
        self._attr_mode = NumberMode.BOX
        self._attr_device_info = get_device_info(device_id, device_info)

    def _prefs(self) -> dict[str, Any]:
        return self._lid_prefs.setdefault(self.device_id, {})

    @property
    def native_value(self) -> int | None:
        """Return the active (or remembered) lid close delay in seconds."""
        device_data = self.coordinator.data.get(self.device_id)
        if not device_data:
            return None
        parsed = parse_capmode((device_data.get("attributes") or {}).get(ATTR_CAPMODE))
        if parsed and parsed["recognition"]:
            return parsed["delay"]
        return int(self._prefs().get("delay", 1))

    async def async_set_native_value(self, value: float) -> None:
        """Write updated capmode delay (enables Recognition Mode if Always Open)."""
        device_data = self.coordinator.data.get(self.device_id)
        if not device_data:
            raise HomeAssistantError("Device data not available")
        delay = int(value)
        attrs = device_data.setdefault("attributes", {})
        old_raw = attrs.get(ATTR_CAPMODE)
        parsed = parse_capmode(old_raw)
        prefs = self._prefs()
        old_prefs = dict(prefs)
        speed = (
            parsed["speed"]
            if parsed and parsed["recognition"] and parsed["speed"]
            else prefs.get("speed", LID_SPEED_FAST)
        )
        new_raw = build_capmode(True, speed, delay)
        prefs["speed"] = speed
        prefs["delay"] = delay
        attrs[ATTR_CAPMODE] = new_raw
        self.coordinator.async_update_listeners()
        try:
            if not await self.api.set_lid_mode(self.device_id, new_raw):
                raise HomeAssistantError("Failed to set lid close delay on device")
        except Exception:
            if old_raw is None:
                attrs.pop(ATTR_CAPMODE, None)
            else:
                attrs[ATTR_CAPMODE] = old_raw
            prefs.clear()
            prefs.update(old_prefs)
            self.coordinator.async_update_listeners()
            raise

    @property
    def available(self) -> bool:
        """Return if entity is available."""
        return (
            self.coordinator.last_update_success
            and self.device_id in self.coordinator.data
        )


class HGSmartMealCallPlayCountNumber(CoordinatorEntity, NumberEntity):
    """Number entity for SF35 meal-call play count (0=mute, 1-3)."""

    _attr_entity_category = EntityCategory.CONFIG

    def __init__(
        self,
        coordinator: HGSmartDataUpdateCoordinator,
        api: HGSmartApiClient,
        device_id: str,
        device_info: dict[str, Any],
    ) -> None:
        """Initialize the number entity."""
        super().__init__(coordinator)
        self.api = api
        self.device_id = device_id
        self._attr_unique_id = f"{device_id}_meal_call_play_count"
        self._attr_name = f"{device_info['name']} Meal Call Play Count"
        self._attr_icon = "mdi:bullhorn"
        self._attr_native_min_value = 0
        self._attr_native_max_value = SF_MAX_VOICE_PLAY_COUNT
        self._attr_native_step = 1
        self._attr_mode = NumberMode.BOX
        self._attr_device_info = get_device_info(device_id, device_info)

    @property
    def native_value(self) -> int | None:
        """Return the current play count (0-3)."""
        device_data = self.coordinator.data.get(self.device_id)
        if not device_data:
            return None
        raw = (device_data.get("attributes") or {}).get(ATTR_CHOOSEVOICE)
        if raw is None:
            return None
        try:
            count = int(str(raw).strip())
        except ValueError:
            return None
        return max(0, min(count, SF_MAX_VOICE_PLAY_COUNT))

    async def async_set_native_value(self, value: float) -> None:
        """Update meal-call play count on the device."""
        device_data = self.coordinator.data.get(self.device_id)
        if not device_data:
            raise HomeAssistantError("Device data not available")
        count = int(value)
        attrs = device_data.setdefault("attributes", {})
        old_val = attrs.get(ATTR_CHOOSEVOICE)
        attrs[ATTR_CHOOSEVOICE] = str(count)
        self.async_write_ha_state()
        try:
            if not await self.api.set_voice_play_count(self.device_id, count):
                raise HomeAssistantError("Failed to set meal call play count on device")
        except Exception:
            if old_val is None:
                attrs.pop(ATTR_CHOOSEVOICE, None)
            else:
                attrs[ATTR_CHOOSEVOICE] = old_val
            self.async_write_ha_state()
            raise

    @property
    def available(self) -> bool:
        """Return if entity is available."""
        return (
            self.coordinator.last_update_success
            and self.device_id in self.coordinator.data
        )
