"""Test coordinator polling, schedule parsing and optimistic schedule writes."""

import asyncio
from copy import deepcopy
from datetime import timedelta

import pytest
from homeassistant.config_entries import SOURCE_REAUTH, ConfigEntryState
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import entity_registry as er

from custom_components.hgsmart.api import HGSmartAuthError
from custom_components.hgsmart.const import DOMAIN
from custom_components.hgsmart.coordinator import PENDING_SCHEDULE_TTL
from custom_components.hgsmart.helpers import async_set_capmode, build_plan_value

from .common import FEEDER, add_entry, poll

DEFAULT_SLOT = {"enabled": False, "hour": 8, "minute": 0, "portions": 1}


def lagging_reads(cloud, count=1):
    """Make the cloud report the previous plans for ``count`` reads after a write."""
    stale = {}
    write = cloud.write

    async def lagging_write(device, *args, **kwargs):
        stale[device] = [deepcopy(cloud.attributes[device])] * count
        return await write(device, *args, **kwargs)

    async def lagging_read(device):
        if stale.get(device):
            return stale[device].pop()
        return await cloud.read(device)

    cloud.api.set_schedule.side_effect = lagging_write
    cloud.api.get_device_attributes.side_effect = lagging_read


async def test_empty_slots_get_default_schedules(hass, cloud, setup_integration):
    coordinator = await setup_integration()
    data = coordinator.data[FEEDER]
    assert data["schedule_slots"] == 6
    assert data["schedules"][0] == {
        "enabled": True, "hour": 18, "minute": 30, "portions": 2, "slot": 0, "suffix": ""
    }
    assert data["schedules"][5] == {**DEFAULT_SLOT, "slot": 5, "suffix": ""}


async def test_sf35_empty_slots_run_every_day(hass, cloud, setup_integration):
    cloud.devices[FEEDER]["type"] = "SF35"
    cloud.attributes[FEEDER] = {"plan0": build_plan_value(7, 0, 3, 0, True, "_0101000")}
    coordinator = await setup_integration()
    data = coordinator.data[FEEDER]
    assert data["schedule_slots"] == 10
    assert data["schedules"][0]["suffix"] == "_0101000"
    assert data["schedules"][9] == {**DEFAULT_SLOT, "slot": 9, "suffix": "_1111111"}


async def test_missing_attributes_leave_no_schedules(hass, cloud, setup_integration):
    cloud.api.get_device_attributes.side_effect = None
    cloud.api.get_device_attributes.return_value = None
    coordinator = await setup_integration()
    data = coordinator.data[FEEDER]
    assert data["schedules"] == {}
    assert data["attributes"] == {}
    assert data["schedule_attributes_available"] is False


async def test_devices_without_id_are_skipped_and_names_defaulted(
    hass, cloud, setup_integration
):
    cloud.devices["broken"] = {"name": "No id"}
    cloud.add_device("unnamed", "S25D")
    cloud.devices["unnamed"].update(name=None, type=None)
    coordinator = await setup_integration()
    assert set(coordinator.data) == {FEEDER, "unnamed"}
    info = coordinator.data["unnamed"]["device_info"]
    assert (info["name"], info["type"]) == ("HGSmart unnamed", "Unknown")


async def test_failing_untested_model_does_not_block_supported_ones(
    hass, cloud, setup_integration
):
    cloud.add_device("fountain", "SW28")
    stats = cloud.get_stats

    async def get_stats(device):
        if device == "fountain":
            raise RuntimeError("unexpected payload")
        return await stats(device)

    cloud.api.get_feeder_stats.side_effect = get_stats
    coordinator = await setup_integration()
    assert set(coordinator.data) == {FEEDER}


async def test_failing_supported_model_retries_setup(hass, cloud):
    cloud.api.get_feeder_stats.side_effect = RuntimeError("cloud down")
    entry = add_entry(hass)
    await hass.config_entries.async_setup(entry.entry_id)
    assert entry.state is ConfigEntryState.SETUP_RETRY


async def test_no_devices_retries_setup(hass, cloud):
    cloud.devices.clear()
    entry = add_entry(hass)
    await hass.config_entries.async_setup(entry.entry_id)
    assert entry.state is ConfigEntryState.SETUP_RETRY


async def test_auth_failure_during_poll_starts_reauth(hass, cloud, setup_integration):
    coordinator = await setup_integration()
    cloud.api.get_devices.side_effect = HGSmartAuthError("refresh token expired")
    await poll(hass, coordinator)
    flows = hass.config_entries.flow.async_progress_by_handler(DOMAIN)
    assert [flow["context"]["source"] for flow in flows] == [SOURCE_REAUTH]


@pytest.mark.parametrize("failure", [False, RuntimeError("timeout")])
async def test_failed_schedule_write_rolls_back(hass, cloud, setup_integration, failure):
    coordinator = await setup_integration()
    if isinstance(failure, Exception):
        cloud.api.set_schedule.side_effect = failure
    else:
        cloud.api.set_schedule.side_effect = None
        cloud.api.set_schedule.return_value = failure

    with pytest.raises((HomeAssistantError, RuntimeError)):
        await coordinator.async_update_schedule(FEEDER, 0, lambda _: {"portions": 5})
    assert coordinator.data[FEEDER]["schedules"][0]["portions"] == 2


async def test_write_to_unknown_slot_is_rejected(hass, cloud, setup_integration):
    coordinator = await setup_integration()
    with pytest.raises(HomeAssistantError, match="has no schedule 7"):
        await coordinator.async_update_schedule(FEEDER, 6, lambda _: {"portions": 5})
    with pytest.raises(HomeAssistantError, match="not loaded"):
        await coordinator.async_update_schedule("other", 0, lambda _: {"portions": 5})
    cloud.api.set_schedule.assert_not_awaited()


async def test_stale_read_after_write_does_not_revert_it(hass, cloud, setup_integration):
    coordinator = await setup_integration()
    lagging_reads(cloud)

    # Portions setter: write, then refresh right away (number.py)
    await coordinator.async_update_schedule(FEEDER, 0, lambda _: {"portions": 5})
    await poll(hass, coordinator)
    assert coordinator.data[FEEDER]["schedules"][0]["portions"] == 5
    assert coordinator.data[FEEDER]["attributes"]["plan0"] == build_plan_value(18, 30, 5, 0)

    # The next write is built from the written schedule, not the stale read
    await coordinator.async_update_schedule(FEEDER, 0, lambda _: {"enabled": False})
    assert cloud.attributes[FEEDER]["plan0"] == build_plan_value(18, 30, 5, 0, False)


async def test_pending_write_gives_way_to_the_cloud_after_its_ttl(
    hass, cloud, setup_integration, freezer, caplog
):
    coordinator = await setup_integration()
    lagging_reads(cloud, count=2)
    await coordinator.async_update_schedule(FEEDER, 0, lambda _: {"portions": 5})

    freezer.tick(timedelta(seconds=PENDING_SCHEDULE_TTL + 1))
    await poll(hass, coordinator)
    assert coordinator.data[FEEDER]["schedules"][0]["portions"] == 2
    assert "still reads" in caplog.text


async def test_non_english_locale_fetches_english_today_events(
    hass, cloud, setup_integration
):
    cloud.api.locale = "it-IT"
    localized = [{"event": "1_1", "eventDesc": "Distribuzione 3", "createTime": "08:00"}]
    english = [{"event": "1_1", "eventDesc": "Scheduled distribution of 3 portion(s).", "createTime": "08:00"}]
    cloud.events_by_locale[(FEEDER, None)] = localized
    cloud.events_by_locale[(FEEDER, "en-US")] = english

    coordinator = await setup_integration()
    data = coordinator.data[FEEDER]
    assert data["today_events"]["events"] == localized
    assert data["today_dispensed"]["total_portions"] == 3
    assert [c.kwargs for c in cloud.api.get_device_today_events.await_args_list] == [
        {},
        {"locale": "en-US"},
    ]

    cloud.events_by_locale[(FEEDER, "en-US")] = None
    await poll(hass, coordinator)
    assert coordinator.data[FEEDER]["today_dispensed"] is None


async def test_english_locale_fetches_today_events_once(hass, cloud, setup_integration):
    cloud.api.locale = "en-US"
    cloud.events[FEEDER] = [
        {"event": "1_1", "eventDesc": "Scheduled distribution of 2 portion(s).", "createTime": "08:00"}
    ]
    coordinator = await setup_integration()
    assert coordinator.data[FEEDER]["today_dispensed"]["total_portions"] == 2
    cloud.api.get_device_today_events.assert_awaited_once_with(FEEDER)


async def test_disabled_portion_sensors_skip_english_events(hass, cloud, setup_integration):
    cloud.api.locale = "it-IT"
    cloud.events[FEEDER] = []
    coordinator = await setup_integration()
    registry = er.async_get(hass)
    # The grams sensor is disabled by default
    registry.async_update_entity(
        registry.async_get_entity_id("sensor", DOMAIN, f"{FEEDER}_today_portions"),
        disabled_by=er.RegistryEntryDisabler.USER,
    )

    cloud.api.get_device_today_events.reset_mock()
    await poll(hass, coordinator)
    cloud.api.get_device_today_events.assert_awaited_once_with(FEEDER)
    assert coordinator.data[FEEDER]["today_dispensed"] is None


async def test_concurrent_capmode_updates_serialize_and_rollback(
    hass, cloud, setup_integration
):
    cloud.devices[FEEDER]["type"] = "SF35"
    cloud.attributes[FEEDER] = {"capmode": "1101"}
    lid_prefs: dict[str, dict[str, object]] = {}

    coordinator = await setup_integration()

    async def slow_set_lid_mode(device, capmode):
        await asyncio.sleep(0.01)
        return await cloud.set_lid_mode(device, capmode)

    cloud.api.set_lid_mode.side_effect = slow_set_lid_mode

    await asyncio.gather(
        async_set_capmode(
            coordinator,
            FEEDER,
            lid_prefs,
            lambda parsed, _prefs: (f"12{parsed['delay']:02d}", {"speed": "Normal", "delay": parsed["delay"]}),
            "fail speed",
        ),
        async_set_capmode(
            coordinator,
            FEEDER,
            lid_prefs,
            lambda parsed, _prefs: ("1207" if parsed and parsed["speed"] == "Normal" else "1107", {"speed": parsed["speed"] if parsed else "Fast", "delay": 7}),
            "fail delay",
        ),
    )
    assert coordinator.data[FEEDER]["attributes"]["capmode"] == "1207"
    assert cloud.attributes[FEEDER]["capmode"] == "1207"

    cloud.api.set_lid_mode.side_effect = None
    cloud.api.set_lid_mode.return_value = False
    with pytest.raises(HomeAssistantError, match="fail delay"):
        await async_set_capmode(
            coordinator,
            FEEDER,
            lid_prefs,
            lambda _parsed, _prefs: ("1310", {"speed": "Slow", "delay": 10}),
            "fail delay",
        )
    assert coordinator.data[FEEDER]["attributes"]["capmode"] == "1207"
    assert lid_prefs[FEEDER] == {"speed": "Normal", "delay": 7}


async def test_overlapping_poll_preserves_capmode_write_and_live_rollback(
    hass, cloud, setup_integration
):
    cloud.devices[FEEDER]["type"] = "SF35"
    cloud.attributes[FEEDER] = {"capmode": "1101"}
    lid_prefs: dict[str, dict[str, object]] = {}
    coordinator = await setup_integration()

    write_started = asyncio.Event()
    allow_finish = asyncio.Event()
    fail_write = False

    async def gated_set_lid_mode(device, capmode):
        write_started.set()
        await allow_finish.wait()
        if fail_write:
            return False
        return await cloud.set_lid_mode(device, capmode)

    cloud.api.set_lid_mode.side_effect = gated_set_lid_mode

    write_task = asyncio.create_task(
        async_set_capmode(
            coordinator,
            FEEDER,
            lid_prefs,
            lambda _parsed, _prefs: ("1207", {"speed": "Normal", "delay": 7}),
            "fail lid",
        )
    )
    await write_started.wait()
    # Poll completes while write is in flight and replaces coordinator.data[FEEDER]
    await poll(hass, coordinator)
    assert coordinator.data[FEEDER]["attributes"]["capmode"] == "1207"
    allow_finish.set()
    await write_task
    assert coordinator.data[FEEDER]["attributes"]["capmode"] == "1207"

    # Now verify rollback still mutates the newly replaced live coordinator dict
    cloud.attributes[FEEDER]["capmode"] = "1207"
    write_started.clear()
    allow_finish.clear()
    fail_write = True
    failed_task = asyncio.create_task(
        async_set_capmode(
            coordinator,
            FEEDER,
            lid_prefs,
            lambda _parsed, _prefs: ("1312", {"speed": "Slow", "delay": 12}),
            "fail lid",
        )
    )
    await write_started.wait()
    await poll(hass, coordinator)
    allow_finish.set()
    with pytest.raises(HomeAssistantError, match="fail lid"):
        await failed_task
    assert coordinator.data[FEEDER]["attributes"]["capmode"] == "1207"
    assert lid_prefs[FEEDER] == {"speed": "Normal", "delay": 7}


async def test_poll_reading_during_a_voice_write_keeps_the_written_value(
    hass, cloud, setup_integration
):
    cloud.devices[FEEDER]["type"] = "SF35"
    cloud.attributes[FEEDER] = {"choosevoice": "1"}
    coordinator = await setup_integration()

    write_gate = asyncio.Event()
    read_started = asyncio.Event()
    read_gate = asyncio.Event()

    async def gated_send(value):
        await write_gate.wait()
        return await cloud.set_voice_play_count(FEEDER, int(value))

    async def gated_read(device):
        attributes = await cloud.read(device)
        read_started.set()
        await read_gate.wait()
        return attributes

    cloud.api.get_device_attributes.side_effect = gated_read
    write_task = asyncio.create_task(
        coordinator.async_write_attribute(
            FEEDER, "choosevoice", lambda _current: "3", gated_send, "fail voice"
        )
    )
    poll_task = asyncio.create_task(poll(hass, coordinator))
    await read_started.wait()

    # The poll read "1", but only publishes after the write has finished
    write_gate.set()
    await write_task
    read_gate.set()
    await poll_task
    assert coordinator.data[FEEDER]["attributes"]["choosevoice"] == "3"
