"""Button platform for HGSmart Pet Feeder."""
import logging
from typing import Any

from homeassistant.components.button import ButtonEntity
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.entity_platform import AddEntitiesCallback
from homeassistant.helpers.update_coordinator import CoordinatorEntity

from .api import HGSmartApiClient
from .const import ATTR_CAPSTATUS, MIN_PORTIONS
from .coordinator import HGSmartConfigEntry, HGSmartDataUpdateCoordinator
from .helpers import get_device_info, get_max_manual_portions, is_sf_model

_LOGGER = logging.getLogger(__name__)


async def async_setup_entry(
    hass: HomeAssistant,
    entry: HGSmartConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    """Set up HGSmart buttons."""
    coordinator = entry.runtime_data.coordinator
    api = entry.runtime_data.api

    entities = []
    for device_id, device_data in coordinator.data.items():
        device_info = device_data["device_info"]
        attributes = device_data.get("attributes") or {}
        entities.append(
            HGSmartFeedButton(
                coordinator,
                api,
                device_id,
                device_info,
                entry.runtime_data.manual_feed_portions,
            )
        )
        entities.append(HGSmartResetDesiccantButton(coordinator, api, device_id, device_info))
        if is_sf_model(device_info) or ATTR_CAPSTATUS in attributes:
            entities.append(HGSmartOpenLidButton(coordinator, api, device_id, device_info))
            entities.append(HGSmartCloseLidButton(coordinator, api, device_id, device_info))

    async_add_entities(entities)


class HGSmartFeedButton(CoordinatorEntity, ButtonEntity):
    """Button to trigger feeding."""

    def __init__(
        self,
        coordinator: HGSmartDataUpdateCoordinator,
        api: HGSmartApiClient,
        device_id: str,
        device_info: dict[str, Any],
        manual_feed_portions: dict[str, int],
    ) -> None:
        """Initialize the button."""
        super().__init__(coordinator)
        self._manual_feed_portions = manual_feed_portions
        self.api = api
        self.device_id = device_id
        self._attr_unique_id = f"{device_id}_feed"
        self._attr_name = f"{device_info['name']} Feed"
        self._attr_icon = "mdi:food"
        self._attr_device_info = get_device_info(device_id, device_info)
        self._device_info = device_info

    async def async_press(self) -> None:
        """Handle the button press."""
        # Get portions from the manual feed portions entity
        portions = self._manual_feed_portions.get(self.device_id, 1)
        device_data = (self.coordinator.data or {}).get(self.device_id) or {}
        device_info = device_data.get("device_info") or self._device_info
        max_portions = get_max_manual_portions(device_info)
        if not (MIN_PORTIONS <= portions <= max_portions):
            raise HomeAssistantError(
                f"Invalid portions {portions}: must be between {MIN_PORTIONS} and {max_portions}"
            )
        _LOGGER.info("Feed button pressed for device %s (%d portions)", self.device_id, portions)
        success = await self.api.send_feed_command(self.device_id, portions)

        if success:
            _LOGGER.info("Feed command sent successfully")
        else:
            _LOGGER.error("Feed command failed")
            raise HomeAssistantError("Failed to send feed command to device")

    @property
    def available(self) -> bool:
        """Return if entity is available."""
        return (
            self.coordinator.last_update_success
            and self.device_id in self.coordinator.data
        )


class HGSmartResetDesiccantButton(CoordinatorEntity, ButtonEntity):
    """Button to reset desiccant expiration timer."""

    def __init__(
        self,
        coordinator: HGSmartDataUpdateCoordinator,
        api: HGSmartApiClient,
        device_id: str,
        device_info: dict[str, Any],
    ) -> None:
        """Initialize the button."""
        super().__init__(coordinator)
        self.api = api
        self.device_id = device_id
        self._attr_unique_id = f"{device_id}_reset_desiccant"
        self._attr_name = f"{device_info['name']} Reset Desiccant"
        self._attr_icon = "mdi:air-filter"
        self._attr_device_info = get_device_info(device_id, device_info)

    async def async_press(self) -> None:
        """Handle the button press."""
        _LOGGER.info("Reset desiccant button pressed for device %s", self.device_id)
        success = await self.api.reset_desiccant(self.device_id)

        if success:
            _LOGGER.info("Desiccant reset successfully")
            # Request coordinator refresh to update the sensor
            await self.coordinator.async_request_refresh()
        else:
            _LOGGER.error("Desiccant reset failed")
            raise HomeAssistantError("Failed to reset desiccant timer")

    @property
    def available(self) -> bool:
        """Return if entity is available."""
        return (
            self.coordinator.last_update_success
            and self.device_id in self.coordinator.data
        )



class _HGSmartLidButton(CoordinatorEntity, ButtonEntity):
    """Base button for manual SF35 lid open/close commands."""

    _open_lid: bool

    def __init__(
        self,
        coordinator: HGSmartDataUpdateCoordinator,
        api: HGSmartApiClient,
        device_id: str,
        device_info: dict[str, Any],
        key: str,
        name: str,
        icon: str,
    ) -> None:
        """Initialize the lid button."""
        super().__init__(coordinator)
        self.api = api
        self.device_id = device_id
        self._attr_unique_id = f"{device_id}_{key}"
        self._attr_name = f"{device_info['name']} {name}"
        self._attr_icon = icon
        self._attr_device_info = get_device_info(device_id, device_info)

    async def async_press(self) -> None:
        """Send manual lid open/close command."""
        action = "open" if self._open_lid else "close"
        if not await self.api.set_lid_open(self.device_id, self._open_lid):
            raise HomeAssistantError(f"Failed to {action} lid on device")
        attrs = ((self.coordinator.data or {}).get(self.device_id) or {}).get("attributes")
        if isinstance(attrs, dict):
            attrs[ATTR_CAPSTATUS] = "1" if self._open_lid else "0"
            self.coordinator.async_update_listeners()

    @property
    def available(self) -> bool:
        """Return if entity is available."""
        return (
            self.coordinator.last_update_success
            and bool(self.coordinator.data)
            and self.device_id in self.coordinator.data
        )


class HGSmartOpenLidButton(_HGSmartLidButton):
    """Button to manually open the SF35 lid."""

    _open_lid = True

    def __init__(self, coordinator, api, device_id, device_info) -> None:
        """Initialize the Open Lid button."""
        super().__init__(coordinator, api, device_id, device_info, "open_lid", "Open Lid", "mdi:door-open")


class HGSmartCloseLidButton(_HGSmartLidButton):
    """Button to manually close the SF35 lid."""

    _open_lid = False

    def __init__(self, coordinator, api, device_id, device_info) -> None:
        """Initialize the Close Lid button."""
        super().__init__(coordinator, api, device_id, device_info, "close_lid", "Close Lid", "mdi:door-closed")
