"""The HGSmart Pet Feeder integration."""
import asyncio
import hashlib
import logging
import shutil
import tempfile
from functools import partial
from pathlib import Path
from typing import Any

from homeassistant.components.frontend import add_extra_js_url
from homeassistant.components.http import StaticPathConfig
from homeassistant.components.lovelace.const import LOVELACE_DATA, MODE_STORAGE
from homeassistant.components.lovelace.resources import ResourceStorageCollection
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import CONF_USERNAME, Platform
from homeassistant.core import HomeAssistant, ServiceCall
from homeassistant.exceptions import (
    ConfigEntryAuthFailed,
    ConfigEntryNotReady,
    HomeAssistantError,
)
from homeassistant.helpers import (
    config_validation as cv,
    device_registry as dr,
    entity_registry as er,
)
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.event import async_track_time_interval
from homeassistant.helpers.typing import ConfigType
from homeassistant.setup import async_setup_component
from homeassistant.util.hass_dict import HassKey
import voluptuous as vol

from .api import HGSmartApiClient, HGSmartConnectionError
from .audio import (
    AUDIO_VOLUME_DEFAULT,
    SILENT_WAV,
    HGSmartAudioError,
    async_convert_audio,
    async_send_audio,
    parse_endpoint,
)
from .const import (
    ATTR_CHILD,
    CONF_COMPENSATE_TIMEZONE_OFFSET,
    CONF_REFRESH_TOKEN,
    CONF_UPDATE_INTERVAL,
    CUSTOM_SOUND_MODELS,
    DEFAULT_UPDATE_INTERVAL,
    DOMAIN,
    MAX_SCHEDULE_SLOTS,
    MIN_PORTIONS,
    WEEKDAYS,
)
from .coordinator import (
    HGSmartConfigEntry,
    HGSmartDataUpdateCoordinator,
    HGSmartRuntimeData,
)
from .helpers import (
    api_locale_from_hass,
    api_timezone_from_hass,
    get_max_manual_portions,
    is_sf_model,
)
from .schedule_offsets import (
    OFFSET_CHECK_INTERVAL,
    HGSmartScheduleOffsets,
    schedule_offset_store,
)

_LOGGER = logging.getLogger(__name__)

# Service constants
SERVICE_FEED = "feed"
SERVICE_MUTE_MEAL_CALL = "mute_meal_call"
SERVICE_SET_SCHEDULE_DAYS = "set_schedule_days"
SERVICE_UPLOAD_SOUND = "upload_sound"
ATTR_DEVICE_ID = "device_id"
ATTR_DAYS = "days"
ATTR_HOST = "host"
ATTR_MEDIA = "media"
ATTR_PORTIONS = "portions"
ATTR_SLOT = "slot"
ATTR_VOLUME = "volume"

AudioTarget = tuple[
    str,
    HGSmartApiClient,
    HGSmartDataUpdateCoordinator,
    HGSmartRuntimeData,
    str,
]

SET_SCHEDULE_DAYS_SCHEMA = vol.Schema(
    {
        vol.Required("device_id"): vol.All(cv.ensure_list, [cv.string]),
        vol.Required(ATTR_SLOT): vol.All(vol.Coerce(int), vol.Range(min=1, max=MAX_SCHEDULE_SLOTS)),
        vol.Required(ATTR_DAYS): vol.All(
            cv.ensure_list, [vol.All(cv.string, vol.Lower, vol.In(WEEKDAYS))], vol.Length(min=1)
        ),
    },
    extra=vol.ALLOW_EXTRA,
)

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)

CARD_URL = f"/{DOMAIN}/feeder-card.js"
CARD_PATH = Path(__file__).parent / "feeder-card.dist.js"
# Set when the card is loaded as a dashboard resource, which each entry ensures
CARD_RESOURCE_URL: HassKey[str] = HassKey(f"{DOMAIN}_card_resource_url")

PLATFORMS: list[Platform] = [
    Platform.SENSOR,
    Platform.BINARY_SENSOR,
    Platform.BUTTON,
    Platform.NUMBER,
    Platform.SELECT,
    Platform.SWITCH,
    Platform.TIME,
]


def _service_device_ids(call: ServiceCall) -> list[str]:
    """Return device registry IDs from either service field representation."""
    raw_ids: str | list[str] | None = None
    target = call.data.get("target")
    if isinstance(target, dict):
        raw_ids = target.get(ATTR_DEVICE_ID)
    if not raw_ids:
        raw_ids = call.data.get(ATTR_DEVICE_ID)
    if isinstance(raw_ids, str):
        return [raw_ids]
    if isinstance(raw_ids, list):
        return raw_ids
    return []


def _find_device_client(
    hass: HomeAssistant, ha_device_id: str
) -> tuple[
    str, HGSmartApiClient, HGSmartDataUpdateCoordinator, HGSmartRuntimeData
] | None:
    """Map a Home Assistant device ID to HGSmart runtime objects."""
    device = dr.async_get(hass).async_get(ha_device_id)
    if not device:
        return None
    cloud_device_id = next(
        (identifier[1] for identifier in device.identifiers if identifier[0] == DOMAIN),
        None,
    )
    if not cloud_device_id:
        return None
    entry: HGSmartConfigEntry
    for entry in hass.config_entries.async_loaded_entries(DOMAIN):
        runtime_data = entry.runtime_data
        if cloud_device_id in runtime_data.coordinator.data:
            return (
                cloud_device_id,
                runtime_data.api,
                runtime_data.coordinator,
                runtime_data,
            )
    return None


def _resolve_audio_devices(
    hass: HomeAssistant, call: ServiceCall
) -> list[AudioTarget]:
    """Resolve selected HA devices and their local audio endpoints."""
    target_device_ids = _service_device_ids(call)
    if not target_device_ids:
        raise HomeAssistantError("No HGSmart feeder was selected")

    resolved_devices = []
    endpoint_override = call.data.get(ATTR_HOST)
    for ha_device_id in target_device_ids:
        runtime = _find_device_client(hass, ha_device_id)
        if runtime is None:
            raise HomeAssistantError(
                f"Device {ha_device_id} is not an available HGSmart feeder"
            )
        cloud_device_id, api_client, device_coordinator, runtime_data = runtime
        device_data = device_coordinator.data[cloud_device_id]
        model = device_data["device_info"].get("type")
        if model not in CUSTOM_SOUND_MODELS:
            raise HomeAssistantError(
                f"Custom meal-call sounds are only supported on the S30D, not {model}"
            )
        endpoint = (
            endpoint_override.strip()
            if isinstance(endpoint_override, str) and endpoint_override.strip()
            else device_data["attributes"].get("ip")
        )
        if not endpoint:
            raise HomeAssistantError(
                "The feeder did not publish its local IP address. Enter it in "
                "the Host field (for example 192.168.1.42)."
            )
        try:
            parse_endpoint(endpoint)
        except HGSmartAudioError as err:
            raise HomeAssistantError(str(err)) from err
        resolved_devices.append(
            (
                cloud_device_id,
                api_client,
                device_coordinator,
                runtime_data,
                endpoint,
            )
        )
    return resolved_devices


async def _async_prepare_sound(
    hass: HomeAssistant,
    media: Any,
    output_path: Path,
    volume_percent: float,
) -> bytes:
    """Resolve a media selector value and convert it to feeder WAV bytes."""
    # Loaded on first use so feeders that never upload a sound don't pay for it.
    from homeassistant.components.ffmpeg import get_ffmpeg_manager
    from homeassistant.components.media_player import async_process_play_media_url
    from homeassistant.components.media_source import async_resolve_media

    for component in ("ffmpeg", "media_source"):
        if not await async_setup_component(hass, component, {}):
            raise HGSmartAudioError(f"Home Assistant could not load {component}")

    if not isinstance(media, dict):
        raise HGSmartAudioError("Select an audio file from Home Assistant media")
    media_content_id = media.get("media_content_id")
    if not isinstance(media_content_id, str) or not media_content_id:
        raise HGSmartAudioError("The selected media has no media_content_id")

    resolved = await async_resolve_media(hass, media_content_id, None)
    if resolved.path:
        input_source = str(resolved.path)
    elif resolved.url:
        input_source = async_process_play_media_url(hass, resolved.url)
    else:
        raise HGSmartAudioError("Home Assistant could not resolve the selected media")

    await async_convert_audio(
        get_ffmpeg_manager(hass).binary,
        input_source,
        output_path,
        volume_percent=volume_percent,
    )
    return await hass.async_add_executor_job(output_path.read_bytes)


def _async_cleanup_retired_entities(
    hass: HomeAssistant,
    coordinator: HGSmartDataUpdateCoordinator,
) -> None:
    """Remove obsolete entity registry entries left behind by older releases."""
    ent_reg = er.async_get(hass)
    for device_id, device_data in coordinator.data.items():
        if not is_sf_model(device_data["device_info"]):
            continue
        retired: list[tuple[str, str]] = [
            ("sensor", f"{device_id}_food_remaining"),
            ("number", f"{device_id}_set_food_remaining"),
            ("number", f"{device_id}_meal_call_play_count"),
            ("select", f"{device_id}_meal_call_sound"),
        ]
        attributes = device_data.get("attributes") or {}
        if (
            device_data.get("schedule_attributes_available")
            and ATTR_CHILD not in attributes
        ):
            retired.append(("switch", f"{device_id}_button_lockout"))

        for platform_domain, unique_id in retired:
            if entity_id := ent_reg.async_get_entity_id(platform_domain, DOMAIN, unique_id):
                _LOGGER.info("Removing retired SF-series entity %s (%s)", entity_id, unique_id)
                ent_reg.async_remove(entity_id)


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Serve the Lovelace card."""
    # Absent in tests, always loaded in a real install
    if "frontend" not in hass.config.components:
        return True
    card = await hass.async_add_executor_job(CARD_PATH.read_bytes)
    await hass.http.async_register_static_paths(
        [StaticPathConfig(CARD_URL, str(CARD_PATH), True)]
    )
    url = f"{CARD_URL}?v={hashlib.sha1(card).hexdigest()[:8]}"
    if _card_resources(hass) is None:
        add_extra_js_url(hass, url)
    else:
        hass.data[CARD_RESOURCE_URL] = url
    return True


def _card_resources(hass: HomeAssistant) -> ResourceStorageCollection | None:
    """Return the dashboard resources, when they're stored in the UI.

    The card is loaded as one of them so it runs after the frontend. An extra
    JS url is imported alongside the frontend's own bundles: when the card wins
    that race, its element is defined before the frontend sets up its custom
    element registry and is lost, so the card editor can't find it.
    """
    lovelace = hass.data.get(LOVELACE_DATA)
    if lovelace is None or lovelace.resource_mode != MODE_STORAGE:
        return None
    return lovelace.resources


async def _async_add_card_resource(hass: HomeAssistant, url: str) -> None:
    """Add the card to the dashboard resources, or update its version."""
    resources = _card_resources(hass)
    await resources.async_get_info()  # Loads the stored resources
    for item in resources.async_items():
        if item["url"].split("?")[0] == CARD_URL:
            if item["url"] != url:
                await resources.async_update_item(item["id"], {"url": url})
            return
    await resources.async_create_item({"res_type": "module", "url": url})


async def _async_remove_card_resource(hass: HomeAssistant) -> None:
    """Remove the card from the dashboard resources."""
    if (resources := _card_resources(hass)) is None:
        return
    await resources.async_get_info()
    for item in list(resources.async_items()):
        if item["url"].split("?")[0] == CARD_URL:
            await resources.async_delete_item(item["id"])


async def async_setup_entry(hass: HomeAssistant, entry: HGSmartConfigEntry) -> bool:
    """Set up HGSmart Pet Feeder from a config entry."""
    compensate_offset = entry.options.get(CONF_COMPENSATE_TIMEZONE_OFFSET, False)
    if not compensate_offset:
        # Re-enabling later starts at the then-current offset, without catch-up.
        await schedule_offset_store(hass, entry.entry_id).async_remove()

    username = entry.data[CONF_USERNAME]
    refresh_token = entry.data.get(CONF_REFRESH_TOKEN)

    def persist_refresh_token(new_token: str) -> None:
        """Save a rotated refresh token so it survives restarts and reloads."""
        if entry.data.get(CONF_REFRESH_TOKEN) != new_token:
            hass.config_entries.async_update_entry(
                entry, data={**entry.data, CONF_REFRESH_TOKEN: new_token}
            )

    api = HGSmartApiClient(
        username,
        refresh_token=refresh_token,
        locale=api_locale_from_hass(hass),
        timezone=api_timezone_from_hass(hass),
        on_token_refresh=persist_refresh_token,
        session=async_get_clientsession(hass),
    )

    # Authenticate
    try:
        authenticated = await api.authenticate()
    except HGSmartConnectionError as err:
        # API down or returning error pages: let HA retry setup later
        # instead of asking the user to log in again
        raise ConfigEntryNotReady(f"HGSmart API unavailable: {err}") from err
    if not authenticated:
        raise ConfigEntryAuthFailed("Refresh token expired or invalid, please reauthenticate")

    update_interval = entry.options.get(
        CONF_UPDATE_INTERVAL,
        entry.data.get(CONF_UPDATE_INTERVAL, DEFAULT_UPDATE_INTERVAL),
    )

    coordinator = HGSmartDataUpdateCoordinator(hass, api, update_interval)

    await coordinator.async_config_entry_first_refresh()

    if compensate_offset:
        offsets = HGSmartScheduleOffsets(hass, entry.entry_id, coordinator)
        await offsets.async_load()
        coordinator.schedule_offsets = offsets

    entry.runtime_data = HGSmartRuntimeData(
        api=api, coordinator=coordinator, options=dict(entry.options)
    )

    dev_reg = dr.async_get(hass)
    for device_id, device_data in coordinator.data.items():
        device_info = device_data["device_info"]

        raw_name = device_info.get("name", f"Device {device_id}")
        clean_name = " ".join(raw_name.split())
        if len(clean_name) > 50:
            clean_name = clean_name[:47] + "..."

        raw_model = device_info.get("type", "Pet Feeder")
        clean_model = " ".join(raw_model.split())

        dev_reg.async_get_or_create(
            config_entry_id=entry.entry_id,
            identifiers={(DOMAIN, device_id)},
            manufacturer="HGSmart",
            model=clean_model,
            name=clean_name,
            sw_version=device_info.get("fwVersion"),
        )

    _async_cleanup_retired_entities(hass, coordinator)

    if card_url := hass.data.get(CARD_RESOURCE_URL):
        await _async_add_card_resource(hass, card_url)

    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)

    if (offsets := coordinator.schedule_offsets) is not None:
        entry.async_create_background_task(
            hass, offsets.async_check(), "hgsmart schedule offset check"
        )
        entry.async_on_unload(
            async_track_time_interval(
                hass, offsets.async_check, OFFSET_CHECK_INTERVAL
            )
        )

    entry.async_on_unload(entry.add_update_listener(async_reload_entry))

    async def handle_feed_service(call: ServiceCall) -> None:
        """Handle the feed service call."""
        _LOGGER.info("Feed service called with full data: %s", call.data)

        portions = call.data.get(ATTR_PORTIONS, 1)

        target_device_ids = _service_device_ids(call)

        if not target_device_ids:
            _LOGGER.error("No devices found in service call. Call data: %s", call.data)
            raise HomeAssistantError("No devices specified in target")

        _LOGGER.info(
            "Feed service called for devices %s with %d portions",
            target_device_ids,
            portions,
        )

        targets: list[tuple[str, HGSmartApiClient]] = []
        for ha_device_id in target_device_ids:
            runtime = _find_device_client(hass, ha_device_id)
            if runtime is None:
                _LOGGER.warning(
                    "Device %s is not an available HGSmart feeder - skipping",
                    ha_device_id,
                )
                continue
            cloud_device_id, api_client, device_coordinator, _ = runtime
            device_info = device_coordinator.data[cloud_device_id]["device_info"]
            max_portions = get_max_manual_portions(device_info)
            if not (MIN_PORTIONS <= portions <= max_portions):
                raise HomeAssistantError(
                    f"Invalid portions {portions} for {cloud_device_id}: "
                    f"must be between {MIN_PORTIONS} and {max_portions}"
                )
            targets.append((cloud_device_id, api_client))

        if not targets:
            raise HomeAssistantError(
                "None of the selected devices are HGSmart pet feeders. "
                "Please select a device from the HGSmart integration."
            )

        for cloud_device_id, api_client in targets:
            success = await api_client.send_feed_command(cloud_device_id, portions)

            if not success:
                raise HomeAssistantError(
                    f"Failed to send feed command to device {cloud_device_id}"
                )

            _LOGGER.info(
                "Feed command sent successfully to %s (%d portions)",
                cloud_device_id,
                portions,
            )

    async def handle_set_schedule_days_service(call: ServiceCall) -> None:
        """Set which local weekdays a schedule slot runs on (SF35 only)."""
        slot = call.data[ATTR_SLOT] - 1  # entity names are 1-based
        days = call.data[ATTR_DAYS]
        dev_reg = dr.async_get(hass)

        processed_any = False
        for ha_device_id in call.data["device_id"]:
            device = dev_reg.async_get(ha_device_id)
            our_device_id = next(
                (i[1] for i in device.identifiers if i[0] == DOMAIN), None
            ) if device else None
            if not our_device_id:
                _LOGGER.warning("Device %s is not an HGSmart device - skipping", ha_device_id)
                continue

            coordinator = next(
                (
                    entry.runtime_data.coordinator
                    for entry in hass.config_entries.async_loaded_entries(DOMAIN)
                    if our_device_id in entry.runtime_data.coordinator.data
                ),
                None,
            )
            if not coordinator:
                raise HomeAssistantError(f"Device {our_device_id} is not loaded")

            await coordinator.async_set_schedule_days(our_device_id, slot, days)
            processed_any = True

        if not processed_any:
            raise HomeAssistantError("None of the selected devices are HGSmart feeders")

    async def _async_install_audio(
        audio: bytes, resolved_devices: list[AudioTarget]
    ) -> None:
        """Upload and activate prepared audio on selected feeders."""
        updated_coordinators: set[HGSmartDataUpdateCoordinator] = set()
        try:
            for (
                cloud_device_id,
                api_client,
                device_coordinator,
                runtime_data,
                endpoint,
            ) in resolved_devices:
                lock = runtime_data.voice_upload_locks.setdefault(
                    cloud_device_id, asyncio.Lock()
                )
                async with lock:
                    voice_url = await api_client.upload_voice_file(audio)
                    if not voice_url:
                        raise HomeAssistantError(
                            f"HGSmart rejected the sound for device {cloud_device_id}"
                        )
                    if not await api_client.set_custom_voice_url(
                        cloud_device_id, voice_url
                    ):
                        raise HomeAssistantError(
                            f"Could not prepare device {cloud_device_id} for the sound"
                        )
                    transfer_may_be_open = True
                    try:
                        if not await api_client.prepare_custom_voice_transfer(
                            cloud_device_id
                        ):
                            raise HomeAssistantError(
                                "Could not open the local audio transfer on "
                                f"{cloud_device_id}"
                            )

                        # The official app gives the feeder half a second to open
                        # its temporary TCP listener.
                        await asyncio.sleep(0.5)
                        await async_send_audio(
                            endpoint,
                            audio,
                            finalize_transfer=partial(
                                api_client.finish_custom_voice_transfer,
                                cloud_device_id,
                            ),
                        )
                        transfer_may_be_open = False
                    finally:
                        if transfer_may_be_open:
                            try:
                                await api_client.finish_custom_voice_transfer(
                                    cloud_device_id
                                )
                            except Exception:  # Best-effort cleanup preserves the cause.
                                _LOGGER.exception(
                                    "Could not close audio transfer mode on %s",
                                    cloud_device_id,
                                )

                    if not await api_client.activate_custom_voice(cloud_device_id):
                        raise HomeAssistantError(
                            "Sound transferred, but activation failed on "
                            f"{cloud_device_id}"
                        )
                    updated_coordinators.add(device_coordinator)
                    _LOGGER.info(
                        "Custom meal-call sound uploaded to HGSmart device %s",
                        cloud_device_id,
                    )
        finally:
            # A coordinator refresh fetches every device on the same account.
            for device_coordinator in updated_coordinators:
                await device_coordinator.async_request_refresh()

    async def handle_upload_sound_service(call: ServiceCall) -> None:
        """Convert and upload a custom meal-call sound."""
        resolved_devices = _resolve_audio_devices(hass, call)

        temp_dir = await hass.async_add_executor_job(
            tempfile.mkdtemp, "", "hgsmart_voice_"
        )
        output_path = Path(temp_dir) / "custom_voice.wav"
        try:
            audio = await _async_prepare_sound(
                hass,
                call.data.get(ATTR_MEDIA),
                output_path,
                call.data.get(ATTR_VOLUME, AUDIO_VOLUME_DEFAULT),
            )

            await _async_install_audio(audio, resolved_devices)
        except HGSmartAudioError as err:
            raise HomeAssistantError(str(err)) from err
        finally:
            await hass.async_add_executor_job(shutil.rmtree, temp_dir, True)

    async def handle_mute_meal_call_service(call: ServiceCall) -> None:
        """Install the shortest valid zero-volume meal-call sound."""
        resolved_devices = _resolve_audio_devices(hass, call)
        try:
            await _async_install_audio(SILENT_WAV, resolved_devices)
        except HGSmartAudioError as err:
            raise HomeAssistantError(str(err)) from err

    if not hass.services.has_service(DOMAIN, SERVICE_FEED):
        hass.services.async_register(
            DOMAIN,
            SERVICE_FEED,
            handle_feed_service,
        )

    # Only accounts with a validated model get the sound services.
    if any(
        device_data["device_info"].get("type") in CUSTOM_SOUND_MODELS
        for device_data in coordinator.data.values()
    ):
        for service, handler in (
            (SERVICE_UPLOAD_SOUND, handle_upload_sound_service),
            (SERVICE_MUTE_MEAL_CALL, handle_mute_meal_call_service),
        ):
            if not hass.services.has_service(DOMAIN, service):
                hass.services.async_register(DOMAIN, service, handler)

    if not hass.services.has_service(DOMAIN, SERVICE_SET_SCHEDULE_DAYS):
        hass.services.async_register(
            DOMAIN,
            SERVICE_SET_SCHEDULE_DAYS,
            handle_set_schedule_days_service,
            schema=SET_SCHEDULE_DAYS_SCHEMA,
        )

    return True


async def async_unload_entry(hass: HomeAssistant, entry: HGSmartConfigEntry) -> bool:
    """Unload a config entry."""
    unload_ok = await hass.config_entries.async_unload_platforms(entry, PLATFORMS)

    if unload_ok:
        offsets = entry.runtime_data.coordinator.schedule_offsets
        if offsets is not None:
            await offsets.async_stop()

    return unload_ok


async def async_reload_entry(hass: HomeAssistant, entry: HGSmartConfigEntry) -> None:
    """Reload config entry when options change."""
    runtime_data = entry.runtime_data
    if (
        entry.options == runtime_data.options
        and entry.data.get(CONF_REFRESH_TOKEN) == runtime_data.api.refresh_token
    ):
        # Only the running client's own rotated token was saved; no reload needed
        return
    await hass.config_entries.async_reload(entry.entry_id)


async def async_remove_entry(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Clean up the stored state of a removed config entry."""
    await schedule_offset_store(hass, entry.entry_id).async_remove()
    # The entry is already gone from the list: remove the card with the last one
    if not hass.config_entries.async_entries(DOMAIN):
        await _async_remove_card_resource(hass)
