"""Select platform for HGSmart Pet Feeder."""
from typing import Any

from homeassistant.components.select import SelectEntity
from homeassistant.const import EntityCategory
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback
from homeassistant.helpers.update_coordinator import CoordinatorEntity

from .api import HGSmartApiClient
from .const import (
    ATTR_CAPMODE,
    ATTR_CHOOSEVOICE,
    LID_MODE_ALWAYS_OPEN,
    LID_MODE_RECOGNITION,
    LID_SPEED_FAST,
    LID_SPEED_NORMAL,
    LID_SPEED_SLOW,
    MEAL_CALL_OPTION_CUSTOM,
    MEAL_CALL_OPTION_DEFAULT,
    SF_MEAL_CALL_OPTIONS,
)
from .coordinator import HGSmartConfigEntry, HGSmartDataUpdateCoordinator
from .helpers import (
    async_set_capmode,
    build_capmode,
    get_device_info,
    is_sf_model,
    parse_capmode,
)


def _read_choosevoice_raw(device_data: dict[str, Any]) -> str | None:
    """Read meal-call voice flag from device status first, then attribute payload."""
    info = device_data.get("device_info")
    if isinstance(info, dict):
        val = info.get(ATTR_CHOOSEVOICE)
        if val is not None:
            return str(val).strip()
    attrs = device_data.get("attributes")
    if isinstance(attrs, dict):
        val = attrs.get(ATTR_CHOOSEVOICE)
        if val is not None:
            return str(val).strip()
    return None


async def async_setup_entry(
    hass: HomeAssistant,
    entry: HGSmartConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    """Set up HGSmart select entities."""
    coordinator = entry.runtime_data.coordinator
    api = entry.runtime_data.api

    entities = []
    for device_id, device_data in coordinator.data.items():
        device_info = device_data["device_info"]
        attributes = device_data.get("attributes") or {}

        # SF models use choosevoice as a Mute / 1x-3x play count selector
        if not is_sf_model(device_info):
            entities.append(
                HGSmartMealCallSoundSelect(coordinator, api, device_id, device_info)
            )
        else:
            entities.append(
                HGSmartMealCallSelect(coordinator, api, device_id, device_info)
            )

        if is_sf_model(device_info) or ATTR_CAPMODE in attributes:
            entities.append(
                HGSmartLidModeSelect(
                    coordinator, device_id, device_info, entry.runtime_data.lid_prefs
                )
            )
            entities.append(
                HGSmartLidCloseSpeedSelect(
                    coordinator, device_id, device_info, entry.runtime_data.lid_prefs
                )
            )

    async_add_entities(entities)


class HGSmartMealCallSoundSelect(CoordinatorEntity, SelectEntity):
    """Select default vs custom recording for the meal call sound."""

    _attr_options = [MEAL_CALL_OPTION_DEFAULT, MEAL_CALL_OPTION_CUSTOM]

    def __init__(
        self,
        coordinator: HGSmartDataUpdateCoordinator,
        api: HGSmartApiClient,
        device_id: str,
        device_info: dict[str, Any],
    ) -> None:
        """Initialize the select."""
        super().__init__(coordinator)
        self.api = api
        self.device_id = device_id
        self._attr_unique_id = f"{device_id}_meal_call_sound"
        self._attr_name = f"{device_info['name']} Meal Call Sound"
        self._attr_icon = "mdi:bullhorn"
        self._attr_device_info = get_device_info(device_id, device_info)

    @property
    def current_option(self) -> str | None:
        """Return Default or Custom from device status (list), then attribute GET."""
        device_data = self.coordinator.data.get(self.device_id)
        if not device_data:
            return None
        raw = _read_choosevoice_raw(device_data)
        if raw is None:
            return MEAL_CALL_OPTION_DEFAULT
        if raw == "1":
            return MEAL_CALL_OPTION_CUSTOM
        return MEAL_CALL_OPTION_DEFAULT

    async def async_select_option(self, option: str) -> None:
        """Apply meal call mode: two PUTs (music then choosevoice)."""
        if option not in self._attr_options:
            raise ValueError(f"Invalid option: {option}")

        custom = option == MEAL_CALL_OPTION_CUSTOM
        await self.coordinator.async_write_attribute(
            self.device_id,
            ATTR_CHOOSEVOICE,
            lambda _current: "1" if custom else "0",
            lambda _value: self.api.set_meal_call_sound_mode(self.device_id, custom),
            "Failed to set meal call sound on device",
        )

        await self.coordinator.async_request_refresh()

    @property
    def available(self) -> bool:
        """Return if entity is available."""
        return (
            self.coordinator.last_update_success
            and self.device_id in self.coordinator.data
        )


class _HGSmartLidSelectBase(CoordinatorEntity, SelectEntity):
    """Shared optimistic update and preference helper for SF35 lid selects."""

    _attr_entity_category = EntityCategory.CONFIG

    def __init__(
        self,
        coordinator: HGSmartDataUpdateCoordinator,
        device_id: str,
        device_info: dict[str, Any],
        lid_prefs: dict[str, dict[str, Any]],
        key: str,
        name: str,
        icon: str,
    ) -> None:
        """Initialize the lid select."""
        super().__init__(coordinator)
        self._lid_prefs = lid_prefs
        self.device_id = device_id
        self._attr_unique_id = f"{device_id}_{key}"
        self._attr_name = f"{device_info['name']} {name}"
        self._attr_icon = icon
        self._attr_device_info = get_device_info(device_id, device_info)

    def _prefs(self) -> dict[str, Any]:
        return self._lid_prefs.setdefault(self.device_id, {})

    def _parsed_capmode(self) -> dict[str, Any] | None:
        device_data = (self.coordinator.data or {}).get(self.device_id) or {}
        attrs = device_data.get("attributes") or {}
        return parse_capmode(attrs.get(ATTR_CAPMODE))

    @property
    def available(self) -> bool:
        """Return if entity is available."""
        return (
            self.coordinator.last_update_success
            and bool(self.coordinator.data)
            and self.device_id in self.coordinator.data
        )


class HGSmartLidModeSelect(_HGSmartLidSelectBase):
    """Select between Always Open and RFID Recognition Mode on SF35."""

    _attr_options = [LID_MODE_RECOGNITION, LID_MODE_ALWAYS_OPEN]

    def __init__(
        self,
        coordinator: HGSmartDataUpdateCoordinator,
        device_id: str,
        device_info: dict[str, Any],
        lid_prefs: dict[str, dict[str, Any]],
    ) -> None:
        """Initialize the lid mode select."""
        super().__init__(
            coordinator, device_id, device_info, lid_prefs,
            "lid_mode", "Lid Mode", "mdi:door",
        )

    @property
    def current_option(self) -> str | None:
        """Return current lid mode."""
        parsed = self._parsed_capmode()
        return parsed["mode"] if parsed else None

    async def async_select_option(self, option: str) -> None:
        """Switch lid mode while remembering recognition speed and delay."""
        if option not in self._attr_options:
            raise ValueError(f"Invalid option: {option}")

        def build(
            parsed: dict[str, Any] | None, prefs: dict[str, Any]
        ) -> tuple[str, dict[str, Any]]:
            if option == LID_MODE_ALWAYS_OPEN:
                if parsed and parsed["recognition"]:
                    prefs = {"speed": parsed["speed"], "delay": parsed["delay"]}
                return "0000", prefs
            speed = prefs.get("speed", LID_SPEED_FAST)
            delay = int(prefs.get("delay", 1))
            return build_capmode(True, speed, delay), {"speed": speed, "delay": delay}

        await async_set_capmode(
            self.coordinator, self.device_id, self._lid_prefs, build, "Failed to set lid mode on device"
        )


class HGSmartLidCloseSpeedSelect(_HGSmartLidSelectBase):
    """Select lid close speed (Fast / Normal / Slow) on SF35."""

    _attr_options = [LID_SPEED_FAST, LID_SPEED_NORMAL, LID_SPEED_SLOW]

    def __init__(
        self,
        coordinator: HGSmartDataUpdateCoordinator,
        device_id: str,
        device_info: dict[str, Any],
        lid_prefs: dict[str, dict[str, Any]],
    ) -> None:
        """Initialize the lid close speed select."""
        super().__init__(
            coordinator, device_id, device_info, lid_prefs,
            "lid_close_speed", "Lid Close Speed", "mdi:speedometer",
        )

    @property
    def current_option(self) -> str | None:
        """Return active or remembered close speed."""
        parsed = self._parsed_capmode()
        if parsed is None:
            return None
        if parsed["recognition"]:
            return parsed["speed"]
        return self._prefs().get("speed", LID_SPEED_FAST)

    async def async_select_option(self, option: str) -> None:
        """Set lid close speed (enables Recognition Mode if Always Open)."""
        if option not in self._attr_options:
            raise ValueError(f"Invalid option: {option}")

        def build(
            parsed: dict[str, Any] | None, prefs: dict[str, Any]
        ) -> tuple[str, dict[str, Any]]:
            delay = (
                parsed["delay"]
                if parsed and parsed["recognition"] and parsed["delay"]
                else int(prefs.get("delay", 1))
            )
            return build_capmode(True, option, delay), {"speed": option, "delay": delay}

        await async_set_capmode(
            self.coordinator,
            self.device_id,
            self._lid_prefs,
            build,
            "Failed to set lid close speed on device",
        )


class HGSmartMealCallSelect(CoordinatorEntity, SelectEntity):
    """Select meal-call behavior on SF35 (Mute or 1x-3x play count)."""

    _attr_entity_category = EntityCategory.CONFIG
    _attr_options = list(SF_MEAL_CALL_OPTIONS)

    def __init__(
        self,
        coordinator: HGSmartDataUpdateCoordinator,
        api: HGSmartApiClient,
        device_id: str,
        device_info: dict[str, Any],
    ) -> None:
        """Initialize the SF35 meal call select."""
        super().__init__(coordinator)
        self.api = api
        self.device_id = device_id
        self._attr_unique_id = f"{device_id}_meal_call"
        self._attr_name = f"{device_info['name']} Meal Call"
        self._attr_device_info = get_device_info(device_id, device_info)

    @property
    def icon(self) -> str:
        """Show a muted icon when set to Mute, otherwise a bullhorn."""
        return "mdi:volume-off" if self.current_option == SF_MEAL_CALL_OPTIONS[0] else "mdi:bullhorn"

    @property
    def current_option(self) -> str | None:
        """Return Mute or 1x-3x from device status / attributes."""
        device_data = (self.coordinator.data or {}).get(self.device_id)
        if not device_data:
            return None
        raw = _read_choosevoice_raw(device_data)
        if raw is None:
            return None
        try:
            idx = int(raw)
        except ValueError:
            return None
        if 0 <= idx < len(SF_MEAL_CALL_OPTIONS):
            return SF_MEAL_CALL_OPTIONS[idx]
        return None

    async def async_select_option(self, option: str) -> None:
        """Set SF35 meal-call mute or play count."""
        if option not in self._attr_options:
            raise ValueError(f"Invalid option: {option}")
        await self.coordinator.async_write_attribute(
            self.device_id,
            ATTR_CHOOSEVOICE,
            lambda _current: str(SF_MEAL_CALL_OPTIONS.index(option)),
            lambda value: self.api.set_voice_play_count(self.device_id, int(value)),
            "Failed to update meal call setting on device",
        )

    @property
    def available(self) -> bool:
        """Return if entity is available."""
        return (
            self.coordinator.last_update_success
            and bool(self.coordinator.data)
            and self.device_id in self.coordinator.data
        )
