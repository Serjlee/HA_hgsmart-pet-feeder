"""Test entity states and actions against the simulated cloud."""

from datetime import datetime, timezone

import pytest
from homeassistant.const import (
    ATTR_ENTITY_ID,
    EntityCategory,
    STATE_OFF,
    STATE_ON,
    STATE_UNAVAILABLE,
    STATE_UNKNOWN,
)
from homeassistant.core import State
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import entity_registry as er
from pytest_homeassistant.common import mock_restore_cache

from custom_components.hgsmart.const import (
    DOMAIN,
    MEAL_CALL_OPTION_CUSTOM,
    MEAL_CALL_OPTION_DEFAULT,
)
from custom_components.hgsmart.helpers import build_plan_value

from .common import ENTRY_ID, FEEDER, add_entry, poll

NOW = datetime(2026, 11, 23, 12, 0, tzinfo=timezone.utc)  # Monday, CET (+1)


@pytest.fixture
async def clock(hass, freezer):
    await hass.config.async_set_time_zone("Europe/Rome")
    freezer.move_to(NOW)
    return freezer


@pytest.fixture
def cloud(cloud):
    """An S30D with two bowls, a backup battery and a custom meal call."""
    cloud.attributes[FEEDER].update(electric="80", batstate="1", child="1", choosevoice="1")
    cloud.stats[FEEDER] = {
        "remaining": 40,
        "desiccantExpire": 12,
        "eating": [
            {"type": "1", "time": 3, "duration": 120},
            {"type": "2", "time": 1, "duration": 30},
        ],
    }
    cloud.events[FEEDER] = [
        {"createTime": "2026-11-23 12:00", "eventDesc": "Meal", "event": "2_1"},
        {"createTime": "2026-11-23 08:00", "eventDesc": "Feeding", "event": "1_1"},
    ]
    return cloud


@pytest.fixture
def sf35(cloud):
    cloud.devices[FEEDER]["type"] = "SF35"
    cloud.attributes[FEEDER] = {
        "plan0": build_plan_value(18, 30, 12, 0, True, "_1010100"),
        "batinfo": "21085",
        "bucketstatus": "0",
        "capstatus": "1",
        "capmode": "1101",
        "choosevoice": "1",
        "eattime": "206_134167160033221",
    }
    cloud.stats[FEEDER] = {"remaining": 0, "eating": [{"type": "0", "time": 2, "duration": 40}]}
    cloud.events[FEEDER] = [
        {"createTime": "2026-11-23 12:00", "eventDesc": "Henry ate for 01m 30s.", "event": "1_51"},
        {"createTime": "2026-11-23 11:00", "eventDesc": "Manual feeding of 2 portion(s).", "event": "1_2"},
        {"createTime": "2026-11-23 08:00", "eventDesc": "Scheduled distribution of 5 portion(s).", "event": "1_1"},
    ]
    return cloud


def state(hass, entity_id):
    return hass.states.get(entity_id).state


def entity_ids(hass):
    return {
        entry.entity_id
        for entry in er.async_entries_for_config_entry(er.async_get(hass), ENTRY_ID)
    }


def cloud_plan(cloud, slot=0):
    return cloud.attributes[FEEDER][f"plan{slot}"]


async def call(hass, domain, service, entity_id, **data):
    await hass.services.async_call(
        domain, service, {ATTR_ENTITY_ID: entity_id, **data}, blocking=True
    )


async def test_s30d_states(hass, cloud, clock, setup_integration):
    await setup_integration()
    assert state(hass, "sensor.feeder_food_remaining") == "40"
    assert state(hass, "sensor.feeder_desiccant_expiry") == "12"
    assert state(hass, "sensor.feeder_battery") == "80"
    assert state(hass, "sensor.feeder_left_bowl_eating_count") == "3"
    assert state(hass, "sensor.feeder_left_bowl_eating_duration") == "120"
    assert state(hass, "sensor.feeder_right_bowl_eating_count") == "1"
    assert state(hass, "sensor.feeder_right_bowl_eating_duration") == "30"
    assert (
        hass.states.get("sensor.feeder_left_bowl_eating_duration").attributes["state_class"]
        == "total_increasing"
    )
    assert hass.states.get("number.feeder_manual_feed_portions").attributes["max"] == 9
    # Non-hopper-2 models count every event except feedings
    events = hass.states.get("sensor.feeder_today_s_events")
    assert events.state == "1"
    assert events.attributes["last_event_desc"] == "Meal"

    assert state(hass, "binary_sensor.feeder_online") == STATE_ON
    assert state(hass, "binary_sensor.feeder_battery_backup") == STATE_ON
    assert state(hass, "switch.feeder_button_lockout") == STATE_ON
    assert state(hass, "select.feeder_meal_call_sound") == MEAL_CALL_OPTION_CUSTOM

    # 18:30 UTC is 19:30 in Rome in winter
    assert state(hass, "time.feeder_schedule_1_time") == "19:30:00"
    assert state(hass, "switch.feeder_schedule_1_enabled") == STATE_ON
    assert state(hass, "number.feeder_schedule_1_portions") == "2"
    assert state(hass, "switch.feeder_schedule_2_enabled") == STATE_OFF
    assert hass.states.get("number.feeder_schedule_1_portions").attributes["max"] == 9
    # S-series models have no weekday mask
    assert "days" not in hass.states.get("switch.feeder_schedule_1_enabled").attributes

    ids = entity_ids(hass)
    assert "time.feeder_schedule_6_time" in ids
    assert "time.feeder_schedule_7_time" not in ids
    assert "binary_sensor.feeder_low_food" not in ids
    assert not any("lid" in i or "battery_charging" in i or "last_" in i for i in ids)


async def test_sf35_states(hass, sf35, clock, setup_integration):
    await setup_integration()
    assert state(hass, "sensor.feeder_battery") == "85"
    assert state(hass, "binary_sensor.feeder_battery_backup") == STATE_ON
    assert state(hass, "binary_sensor.feeder_battery_charging") == STATE_ON
    assert state(hass, "binary_sensor.feeder_lid") == STATE_ON
    low_food = hass.states.get("binary_sensor.feeder_low_food")
    assert low_food.state == STATE_OFF
    assert low_food.attributes["device_class"] == "problem"
    # SF-series report their single bowl as type "0" and average meal duration
    assert state(hass, "sensor.feeder_eating_count") == "2"
    assert state(hass, "sensor.feeder_eating_duration") == "40"
    assert hass.states.get("sensor.feeder_eating_duration").attributes["state_class"] == "measurement"
    assert hass.states.get("number.feeder_manual_feed_portions").attributes["max"] == 6
    portions = hass.states.get("sensor.feeder_today_s_dispensed_portions")
    assert portions.state == "7"
    assert portions.attributes["scheduled_portions"] == 5
    assert portions.attributes["manual_portions"] == 2
    assert state(hass, "select.feeder_lid_mode") == "Recognition Mode"
    assert state(hass, "select.feeder_lid_close_speed") == "Fast"
    assert state(hass, "number.feeder_lid_close_delay") == "1"
    assert state(hass, "select.feeder_meal_call") == "1x"
    meal = hass.states.get("sensor.feeder_last_meal_duration")
    assert meal.state == "206"
    assert meal.attributes["rfid_tag"] == "134167160033221"

    # 18:30 UTC Mon/Wed/Fri is 19:30 Mon/Wed/Fri in Rome
    schedule = hass.states.get("switch.feeder_schedule_1_enabled")
    assert schedule.attributes["days"] == ["mon", "wed", "fri"]
    assert hass.states.get("number.feeder_schedule_1_portions").attributes["max"] == 24

    ids = entity_ids(hass)
    ent_reg = er.async_get(hass)
    for config_eid in (
        "select.feeder_lid_mode",
        "select.feeder_lid_close_speed",
        "number.feeder_lid_close_delay",
        "select.feeder_meal_call",
        "number.feeder_grams_per_portion",
    ):
        assert ent_reg.async_get(config_eid).entity_category is EntityCategory.CONFIG
    assert "time.feeder_schedule_10_time" in ids
    for missing in (
        "sensor.feeder_food_remaining",
        "number.feeder_set_food_remaining",
        "number.feeder_meal_call_play_count",
        "switch.feeder_button_lockout",
        "select.feeder_meal_call_sound",
        "sensor.feeder_left_bowl_eating_count",
    ):
        assert missing not in ids


async def test_sf35_without_battery(hass, sf35, clock, setup_integration):
    sf35.attributes[FEEDER].update(batinfo="00255", capstatus="0")
    await setup_integration()
    assert state(hass, "sensor.feeder_battery") == "unknown"
    assert state(hass, "binary_sensor.feeder_battery_backup") == STATE_OFF
    assert state(hass, "binary_sensor.feeder_battery_charging") == STATE_OFF
    assert state(hass, "binary_sensor.feeder_lid") == STATE_OFF


async def test_unknown_lid_value_makes_the_sensor_unavailable(
    hass, sf35, clock, setup_integration
):
    coordinator = await setup_integration()
    sf35.attributes[FEEDER]["capstatus"] = "9"
    await poll(hass, coordinator)
    assert state(hass, "binary_sensor.feeder_lid") == STATE_UNAVAILABLE


async def test_single_hopper_model_counts_feedings_only(hass, cloud, clock, setup_integration):
    cloud.devices[FEEDER]["type"] = "S25D"
    await setup_integration()
    assert state(hass, "sensor.feeder_today_s_events") == "1"
    assert not any("eating" in i for i in entity_ids(hass))


async def test_failed_poll_makes_entities_unavailable(hass, cloud, clock, setup_integration):
    coordinator = await setup_integration()
    cloud.api.get_feeder_stats.side_effect = RuntimeError("cloud down")
    await poll(hass, coordinator)
    assert state(hass, "sensor.feeder_food_remaining") == STATE_UNAVAILABLE
    assert state(hass, "switch.feeder_schedule_1_enabled") == STATE_UNAVAILABLE


async def test_schedule_switch_writes_the_plan(hass, cloud, clock, setup_integration):
    await setup_integration()
    await call(hass, "switch", "turn_off", "switch.feeder_schedule_1_enabled")
    assert cloud.attributes[FEEDER]["plan0"] == build_plan_value(18, 30, 2, 0, False)
    assert state(hass, "switch.feeder_schedule_1_enabled") == STATE_OFF


async def test_schedule_portions_write_the_plan(hass, cloud, clock, setup_integration):
    await setup_integration()
    await call(hass, "number", "set_value", "number.feeder_schedule_1_portions", value=7)
    assert cloud.attributes[FEEDER]["plan0"] == build_plan_value(18, 30, 7, 0)
    assert state(hass, "number.feeder_schedule_1_portions") == "7"


async def test_schedule_time_is_written_in_utc(hass, cloud, clock, setup_integration):
    await setup_integration()
    await call(hass, "time", "set_value", "time.feeder_schedule_1_time", time="07:45:00")
    assert cloud.attributes[FEEDER]["plan0"] == build_plan_value(6, 45, 2, 0)
    assert state(hass, "time.feeder_schedule_1_time") == "07:45:00"


async def test_sf35_time_across_utc_midnight_keeps_local_days(
    hass, sf35, clock, setup_integration
):
    await setup_integration()
    # 00:30 Rome on Mon/Wed/Fri is 23:30 UTC on Sun/Tue/Thu
    await call(hass, "time", "set_value", "time.feeder_schedule_1_time", time="00:30:00")
    assert cloud_plan(sf35) == build_plan_value(23, 30, 12, 0, True, "_0101001")
    schedule = hass.states.get("switch.feeder_schedule_1_enabled")
    assert schedule.attributes["days"] == ["mon", "wed", "fri"]


async def test_feed_button_uses_manual_feed_portions(hass, cloud, clock, setup_integration):
    await setup_integration()
    await call(hass, "number", "set_value", "number.feeder_manual_feed_portions", value=4)
    await call(hass, "button", "press", "button.feeder_feed")
    cloud.api.send_feed_command.assert_awaited_once_with(FEEDER, 4)


async def test_buttons_raise_when_the_cloud_refuses(hass, cloud, clock, setup_integration):
    await setup_integration()
    cloud.api.send_feed_command.return_value = False
    cloud.api.reset_desiccant.return_value = False
    with pytest.raises(HomeAssistantError):
        await call(hass, "button", "press", "button.feeder_feed")
    with pytest.raises(HomeAssistantError):
        await call(hass, "button", "press", "button.feeder_reset_desiccant")


async def test_reset_desiccant(hass, cloud, clock, setup_integration):
    await setup_integration()
    await call(hass, "button", "press", "button.feeder_reset_desiccant")
    cloud.api.reset_desiccant.assert_awaited_once_with(FEEDER)


async def test_set_food_remaining(hass, cloud, clock, setup_integration):
    await setup_integration()
    await call(hass, "number", "set_value", "number.feeder_set_food_remaining", value=75)
    cloud.api.set_food_remaining.assert_awaited_once_with(FEEDER, 75)
    await hass.async_block_till_done()
    assert state(hass, "sensor.feeder_food_remaining") == "75"


async def test_button_lockout(hass, cloud, clock, setup_integration):
    await setup_integration()
    await call(hass, "switch", "turn_off", "switch.feeder_button_lockout")
    cloud.api.set_button_lockout.assert_awaited_once_with(FEEDER, False)
    assert state(hass, "switch.feeder_button_lockout") == STATE_OFF


async def test_failed_button_lockout_rolls_back(hass, cloud, clock, setup_integration):
    await setup_integration()
    cloud.api.set_button_lockout.side_effect = None
    cloud.api.set_button_lockout.return_value = False
    with pytest.raises(HomeAssistantError):
        await call(hass, "switch", "turn_off", "switch.feeder_button_lockout")
    assert state(hass, "switch.feeder_button_lockout") == STATE_ON


async def test_meal_call_sound(hass, cloud, clock, setup_integration):
    await setup_integration()
    await call(
        hass, "select", "select_option", "select.feeder_meal_call_sound",
        option=MEAL_CALL_OPTION_DEFAULT,
    )
    cloud.api.set_meal_call_sound_mode.assert_awaited_once_with(FEEDER, False)
    assert state(hass, "select.feeder_meal_call_sound") == MEAL_CALL_OPTION_DEFAULT


async def test_failed_meal_call_sound_rolls_back(hass, cloud, clock, setup_integration):
    await setup_integration()
    cloud.api.set_meal_call_sound_mode.side_effect = RuntimeError("timeout")
    with pytest.raises(RuntimeError):
        await call(
            hass, "select", "select_option", "select.feeder_meal_call_sound",
            option=MEAL_CALL_OPTION_DEFAULT,
        )
    assert state(hass, "select.feeder_meal_call_sound") == MEAL_CALL_OPTION_CUSTOM



async def test_sf35_lid_controls_and_memory(hass, sf35, clock, setup_integration):
    await setup_integration()
    await call(hass, "select", "select_option", "select.feeder_lid_close_speed", option="Normal")
    assert sf35.attributes[FEEDER]["capmode"] == "1201"
    await call(hass, "number", "set_value", "number.feeder_lid_close_delay", value=5)
    assert sf35.attributes[FEEDER]["capmode"] == "1205"

    await call(hass, "select", "select_option", "select.feeder_lid_mode", option="Always Open")
    assert sf35.attributes[FEEDER]["capmode"] == "0000"
    await call(
        hass, "select", "select_option", "select.feeder_lid_mode", option="Recognition Mode"
    )
    assert sf35.attributes[FEEDER]["capmode"] == "1205"

    await call(hass, "button", "press", "button.feeder_close_lid")
    assert state(hass, "binary_sensor.feeder_lid") == STATE_OFF
    await call(hass, "button", "press", "button.feeder_open_lid")
    assert state(hass, "binary_sensor.feeder_lid") == STATE_ON


async def test_sf35_meal_call_play_count(hass, sf35, clock, setup_integration):
    await setup_integration()
    await call(hass, "select", "select_option", "select.feeder_meal_call", option="3x")
    assert sf35.attributes[FEEDER]["choosevoice"] == "3"
    assert state(hass, "select.feeder_meal_call") == "3x"
    await call(hass, "select", "select_option", "select.feeder_meal_call", option="Mute")
    assert sf35.attributes[FEEDER]["choosevoice"] == "0"
    assert state(hass, "select.feeder_meal_call") == "Mute"


async def test_grams_entities_disabled_by_default(hass, sf35, clock, setup_integration):
    await setup_integration()
    ent_reg = er.async_get(hass)
    for eid in (
        "number.feeder_grams_per_portion",
        "sensor.feeder_today_s_food_dispensed",
    ):
        entry = ent_reg.async_get(eid)
        assert entry is not None
        assert entry.disabled_by is er.RegistryEntryDisabler.INTEGRATION
        assert hass.states.get(eid) is None


async def test_grams_per_portion_updates_food_dispensed(hass, sf35, clock, setup_integration):
    await setup_integration()
    ent_reg = er.async_get(hass)
    for eid in (
        "number.feeder_grams_per_portion",
        "sensor.feeder_today_s_food_dispensed",
    ):
        ent_reg.async_update_entity(eid, disabled_by=None)
    await hass.config_entries.async_reload(ENTRY_ID)
    await hass.async_block_till_done()

    await call(hass, "number", "set_value", "number.feeder_grams_per_portion", value=8.5)
    assert float(state(hass, "sensor.feeder_today_s_food_dispensed")) == 59.5


async def test_today_portions_unknown_when_today_events_unavailable(
    hass, sf35, clock, setup_integration
):
    coordinator = await setup_integration()
    assert state(hass, "sensor.feeder_today_s_dispensed_portions") == "7"

    saved_events = sf35.events.pop(FEEDER)
    await poll(hass, coordinator)
    sensor_state = hass.states.get("sensor.feeder_today_s_dispensed_portions")
    assert sensor_state.state == STATE_UNKNOWN
    assert "scheduled_portions" not in sensor_state.attributes

    sf35.events[FEEDER] = saved_events
    await poll(hass, coordinator)
    assert state(hass, "sensor.feeder_today_s_dispensed_portions") == "7"


async def test_sf35_low_food_alert_and_unknown_value(hass, sf35, clock, setup_integration):
    coordinator = await setup_integration()
    assert state(hass, "binary_sensor.feeder_low_food") == STATE_OFF

    sf35.attributes[FEEDER]["bucketstatus"] = "1"
    await poll(hass, coordinator)
    assert state(hass, "binary_sensor.feeder_low_food") == STATE_ON

    sf35.attributes[FEEDER]["bucketstatus"] = "0"
    await poll(hass, coordinator)
    assert state(hass, "binary_sensor.feeder_low_food") == STATE_OFF

    sf35.attributes[FEEDER]["bucketstatus"] = "9"
    await poll(hass, coordinator)
    assert state(hass, "binary_sensor.feeder_low_food") == STATE_UNAVAILABLE


async def test_sf35_removes_retired_entities_from_registry(hass, sf35, clock):
    entry = add_entry(hass)
    ent_reg = er.async_get(hass)
    retired = (
        ("sensor", f"{FEEDER}_food_remaining"),
        ("number", f"{FEEDER}_set_food_remaining"),
        ("number", f"{FEEDER}_meal_call_play_count"),
        ("select", f"{FEEDER}_meal_call_sound"),
        ("switch", f"{FEEDER}_button_lockout"),
    )
    for platform_domain, unique_id in retired:
        ent_reg.async_get_or_create(
            platform_domain, DOMAIN, unique_id, config_entry=entry
        )

    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()

    for platform_domain, unique_id in retired:
        assert ent_reg.async_get_entity_id(platform_domain, DOMAIN, unique_id) is None

    ids = entity_ids(hass)
    assert "binary_sensor.feeder_low_food" in ids
    assert "select.feeder_meal_call" in ids


async def test_sf35_keeps_lockout_when_attributes_unavailable(hass, sf35, clock):
    sf35.api.get_device_attributes.side_effect = None
    sf35.api.get_device_attributes.return_value = None
    entry = add_entry(hass)
    ent_reg = er.async_get(hass)
    ent_reg.async_get_or_create(
        "switch", DOMAIN, f"{FEEDER}_button_lockout", config_entry=entry
    )

    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()

    assert ent_reg.async_get_entity_id("switch", DOMAIN, f"{FEEDER}_button_lockout") is not None


async def test_grams_per_portion_restore_refreshes_food_dispensed(
    hass, sf35, clock
):
    entry = add_entry(hass)
    ent_reg = er.async_get(hass)
    ent_reg.async_get_or_create(
        "number",
        DOMAIN,
        f"{FEEDER}_grams_per_portion",
        config_entry=entry,
        suggested_object_id="feeder_grams_per_portion",
        disabled_by=None,
    )
    ent_reg.async_get_or_create(
        "sensor",
        DOMAIN,
        f"{FEEDER}_today_food_dispensed",
        config_entry=entry,
        suggested_object_id="feeder_today_s_food_dispensed",
        disabled_by=None,
    )
    mock_restore_cache(hass, [State("number.feeder_grams_per_portion", "5.0")])
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    assert state(hass, "number.feeder_grams_per_portion") == "5.0"
    assert float(state(hass, "sensor.feeder_today_s_food_dispensed")) == 35.0


async def test_sf35_entities_register_without_attributes_and_recover(
    hass, sf35, clock, setup_integration
):
    sf35.api.get_device_attributes.side_effect = None
    sf35.api.get_device_attributes.return_value = None
    coordinator = await setup_integration()

    ids = entity_ids(hass)
    for expected in (
        "binary_sensor.feeder_low_food",
        "button.feeder_open_lid",
        "button.feeder_close_lid",
        "select.feeder_lid_mode",
        "select.feeder_lid_close_speed",
        "select.feeder_meal_call",
        "number.feeder_lid_close_delay",
    ):
        assert expected in ids

    assert state(hass, "binary_sensor.feeder_low_food") == STATE_UNAVAILABLE
    assert state(hass, "select.feeder_lid_mode") == STATE_UNKNOWN
    assert state(hass, "select.feeder_lid_close_speed") == STATE_UNKNOWN
    assert state(hass, "number.feeder_lid_close_delay") == STATE_UNKNOWN
    assert state(hass, "select.feeder_meal_call") == STATE_UNKNOWN

    sf35.api.get_device_attributes.side_effect = sf35.read
    await poll(hass, coordinator)

    assert state(hass, "binary_sensor.feeder_low_food") == STATE_OFF
    assert state(hass, "select.feeder_lid_mode") == "Recognition Mode"
    assert state(hass, "select.feeder_lid_close_speed") == "Fast"
    assert state(hass, "number.feeder_lid_close_delay") == "1"
    assert state(hass, "select.feeder_meal_call") == "1x"

    await call(hass, "select", "select_option", "select.feeder_lid_mode", option="Always Open")
    assert state(hass, "select.feeder_lid_mode") == "Always Open"
    assert state(hass, "select.feeder_lid_close_speed") == "Fast"
    assert state(hass, "number.feeder_lid_close_delay") == "1"
