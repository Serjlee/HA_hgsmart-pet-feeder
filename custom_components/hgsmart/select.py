"""Select platform for HGSmart Pet Feeder."""
from typing import Any

from homeassistant.components.select import SelectEntity
from homeassistant.const import EntityCategory
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError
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
from .helpers import build_capmode, get_device_info, is_sf_model, parse_capmode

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


def _write_choosevoice_optimistic(device_data: dict[str, Any], value: str) -> None:
    """Mirror new voice value into status and attributes for instant UI feedback."""
    attrs = device_data.setdefault("attributes", {})
    attrs[ATTR_CHOOSEVOICE] = value
    info = device_data.setdefault("device_info", {})
    info[ATTR_CHOOSEVOICE] = value


def _snapshot_choosevoice_keys(device_data: dict[str, Any]) -> tuple[dict[str, Any], dict[str, Any]]:
    """Copy current choosevoice-related keys from attributes and device status."""
    attrs = device_data.get("attributes") or {}
    attr_keys = {k: attrs[k] for k in attrs if k == ATTR_CHOOSEVOICE}
    info = device_data.get("device_info") or {}
    info_keys = {k: info[k] for k in info if k == ATTR_CHOOSEVOICE}
    return (attr_keys, info_keys)


def _restore_choosevoice_keys(
    device_data: dict[str, Any],
    attr_keys: dict[str, Any],
    info_keys: dict[str, Any],
) -> None:
    """Restore attributes and device_info choosevoice keys to a prior snapshot."""
    attrs = device_data.setdefault("attributes", {})
    if ATTR_CHOOSEVOICE in attrs and ATTR_CHOOSEVOICE not in attr_keys:
        attrs.pop(ATTR_CHOOSEVOICE, None)
    attrs.update(attr_keys)

    info = device_data.setdefault("device_info", {})
    if ATTR_CHOOSEVOICE in info and ATTR_CHOOSEVOICE not in info_keys:
        info.pop(ATTR_CHOOSEVOICE, None)
    info.update(info_keys)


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
        elif ATTR_CHOOSEVOICE in attributes:
            entities.append(
                HGSmartMealCallSelect(coordinator, api, device_id, device_info)
            )

        if ATTR_CAPMODE in attributes:
            entities.append(
                HGSmartLidModeSelect(
                    coordinator, api, device_id, device_info, entry.runtime_data.lid_prefs
                )
            )
            entities.append(
                HGSmartLidCloseSpeedSelect(
                    coordinator, api, device_id, device_info, entry.runtime_data.lid_prefs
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
        device_data = self.coordinator.data.get(self.device_id)
        if not device_data:
            raise HomeAssistantError("Device data not available")

        new_val = "1" if custom else "0"
        snap_attr, snap_info = _snapshot_choosevoice_keys(device_data)
        _write_choosevoice_optimistic(device_data, new_val)
        self.async_write_ha_state()

        try:
            success = await self.api.set_meal_call_sound_mode(self.device_id, custom)
            if not success:
                raise HomeAssistantError("Failed to set meal call sound on device")
        except Exception:
            _restore_choosevoice_keys(device_data, snap_attr, snap_info)
            self.async_write_ha_state()
            raise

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
        api: HGSmartApiClient,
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
        self.api = api
        self.device_id = device_id
        self._attr_unique_id = f"{device_id}_{key}"
        self._attr_name = f"{device_info['name']} {name}"
        self._attr_icon = icon
        self._attr_device_info = get_device_info(device_id, device_info)

    def _prefs(self) -> dict[str, Any]:
        return self._lid_prefs.setdefault(self.device_id, {})

    def _parsed_capmode(self) -> dict[str, Any] | None:
        device_data = self.coordinator.data.get(self.device_id) or {}
        attrs = device_data.get("attributes") or {}
        return parse_capmode(attrs.get(ATTR_CAPMODE))

    async def _apply_capmode(
        self,
        new_raw: str,
        new_prefs: dict[str, Any],
        error_msg: str,
    ) -> None:
        device_data = self.coordinator.data.get(self.device_id)
        if not device_data:
            raise HomeAssistantError("Device data not available")
        attrs = device_data.setdefault("attributes", {})
        old_raw = attrs.get(ATTR_CAPMODE)
        prefs = self._prefs()
        old_prefs = dict(prefs)

        prefs.clear()
        prefs.update(new_prefs)
        attrs[ATTR_CAPMODE] = new_raw
        self.coordinator.async_update_listeners()
        try:
            if not await self.api.set_lid_mode(self.device_id, new_raw):
                raise HomeAssistantError(error_msg)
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


class HGSmartLidModeSelect(_HGSmartLidSelectBase):
    """Select between Always Open and RFID Recognition Mode on SF35."""

    _attr_options = [LID_MODE_RECOGNITION, LID_MODE_ALWAYS_OPEN]

    def __init__(
        self,
        coordinator: HGSmartDataUpdateCoordinator,
        api: HGSmartApiClient,
        device_id: str,
        device_info: dict[str, Any],
        lid_prefs: dict[str, dict[str, Any]],
    ) -> None:
        """Initialize the lid mode select."""
        super().__init__(
            coordinator, api, device_id, device_info, lid_prefs,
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
        parsed = self._parsed_capmode()
        prefs = dict(self._prefs())
        if option == LID_MODE_ALWAYS_OPEN:
            if parsed and parsed["recognition"]:
                prefs = {"speed": parsed["speed"], "delay": parsed["delay"]}
            await self._apply_capmode("0000", prefs, "Failed to set lid mode on device")
            return
        speed = prefs.get("speed", LID_SPEED_FAST)
        delay = int(prefs.get("delay", 1))
        new_raw = build_capmode(True, speed, delay)
        await self._apply_capmode(
            new_raw, {"speed": speed, "delay": delay}, "Failed to set lid mode on device"
        )


class HGSmartLidCloseSpeedSelect(_HGSmartLidSelectBase):
    """Select lid close speed (Fast / Normal / Slow) on SF35."""

    _attr_options = [LID_SPEED_FAST, LID_SPEED_NORMAL, LID_SPEED_SLOW]

    def __init__(
        self,
        coordinator: HGSmartDataUpdateCoordinator,
        api: HGSmartApiClient,
        device_id: str,
        device_info: dict[str, Any],
        lid_prefs: dict[str, dict[str, Any]],
    ) -> None:
        """Initialize the lid close speed select."""
        super().__init__(
            coordinator, api, device_id, device_info, lid_prefs,
            "lid_close_speed", "Lid Close Speed", "mdi:speedometer",
        )

    @property
    def current_option(self) -> str | None:
        """Return active or remembered close speed."""
        parsed = self._parsed_capmode()
        if parsed and parsed["recognition"]:
            return parsed["speed"]
        return self._prefs().get("speed", LID_SPEED_FAST)

    async def async_select_option(self, option: str) -> None:
        """Set lid close speed (enables Recognition Mode if Always Open)."""
        if option not in self._attr_options:
            raise ValueError(f"Invalid option: {option}")
        parsed = self._parsed_capmode()
        delay = (
            parsed["delay"]
            if parsed and parsed["recognition"] and parsed["delay"]
            else int(self._prefs().get("delay", 1))
        )
        new_raw = build_capmode(True, option, delay)
        await self._apply_capmode(
            new_raw, {"speed": option, "delay": delay}, "Failed to set lid close speed on device"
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
        device_data = self.coordinator.data.get(self.device_id)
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
        device_data = self.coordinator.data.get(self.device_id)
        if not device_data:
            raise HomeAssistantError("Device data not available")

        count = SF_MEAL_CALL_OPTIONS.index(option)
        attr_keys, info_keys = _snapshot_choosevoice_keys(device_data)
        _write_choosevoice_optimistic(device_data, str(count))
        self.async_write_ha_state()

        try:
            if not await self.api.set_voice_play_count(self.device_id, count):
                raise HomeAssistantError("Failed to update meal call setting on device")
        except Exception:
            _restore_choosevoice_keys(device_data, attr_keys, info_keys)
            self.async_write_ha_state()
            raise

    @property
    def available(self) -> bool:
        """Return if entity is available."""
        return (
            self.coordinator.last_update_success
            and self.device_id in self.coordinator.data
        )
