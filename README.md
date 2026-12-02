# HGSmart Pet Feeder Integration for Home Assistant

A custom Home Assistant integration for Honey Guardian/Guaridan/Guaridian S30D/S25D Pet Feeder, providing a replacement for the (horrid) HGSmart app.

This integration was developed through reverse engineering of the HGSmart Android application and provides access to feeding schedules, manual feeding, food level monitoring, and device status.

## Features

- Manual feeding button with configurable portions
- Access to the programmable feeding schedules of the device
- Real-time food level monitoring
- Desiccant expiration tracking and reset
- Service for custom integrations / schedules (but you'll need to trust the HGSmart APIs and the pet feeder Wi-Fi connectivity)
- Eating sensors for supported devices
- Event logs
- Custom meal-call sound upload from Home Assistant media (S30D only)

## Automatic timezone compensation

In the integration's **Configure** options, enable **Automatically compensate for
timezone offset changes** (off by default) to keep meals at the same local time
when Home Assistant's timezone offset changes, including daylight saving time.
The integration checks the offset every five minutes, independently of the normal
update interval, and at startup. It adjusts each existing feeder schedule by
`previous offset - current offset`, wrapping around midnight, without changing
portions or whether a schedule is enabled.

For example, a 20:30 meal in Europe/Paris uses 18:30 UTC in summer and 19:30 UTC
in winter. Enabling this option establishes a reference from the current
schedules; it does **not** fix an earlier shift. Set the desired meal times once
if they have already shifted. Disabling the option leaves the feeder schedules
as they are; re-enabling establishes a new reference.

Offsets and unfinished corrections survive restarts. When a correction is
unconfirmed, retries are spaced out per feeder, up to one hour apart, without
applying the same shift twice. An offset change while Home Assistant is stopped
is caught in the background at startup.
HA and the HGSmart cloud must be available to apply changes; the feeder continues
to use its previous schedules until compensation succeeds. Manual time changes
in HA use the current offset and become the reference for that slot. Avoid editing
the same schedules in the official app while compensation is pending.

## Custom meal-call sound

Use the `hgsmart.upload_sound` action and select an audio file from Home
Assistant media. The integration converts it to the feeder's PCM 16-bit,
22.05 kHz mono WAV format, uploads it to HGSmart, and transfers it to the feeder
over the local network. Only the S30D is supported so far: the sound actions
appear only when the account has one, and other models are rejected until the
transfer is validated on them.

Home Assistant and the feeder must be on the same LAN. When the device data
contains a local IP, the integration uses it automatically. Otherwise, fill in
the optional **Host** field with the feeder's reserved DHCP address (for example
`192.168.1.42`); TCP port 3333 is used by default. Like the official app, the
selected recording is trimmed automatically to ten seconds of useful audio.
The conversion adds 250 ms of digital silence before and after it, outside that
ten-second limit, so the speaker fade affects the padding rather than the sound.

The optional **Volume** field uses a percentage: `100%` preserves the source,
`25%` uses one quarter of its amplitude, and values up to `200%` can amplify it.
Amplification above `100%` is passed through a limiter to prevent clipping.

Use `hgsmart.mute_meal_call` to silence scheduled meals without selecting an
audio file. It installs a precomputed 46-byte WAV containing one zero-amplitude
sample—the shortest valid non-empty sound in this PCM format.

The reverse-engineered protocol and current hardware-validation status are
documented in [docs/audio-upload-protocol.md](docs/audio-upload-protocol.md).

For hardware tests without Home Assistant, use the deliberately limited
[`tools/upload_sound.py`](tools/upload_sound.py) utility. It implements sound
upload only; it neither exposes nor calls a feeding operation. See
[`tools/README.md`](tools/README.md) for setup and usage.

## Dashboard card

The integration ships a card with status, manual feeding, the feeding schedule
and today's activity. Add it from **Add card → HGSmart Pet Feeder**, or in YAML:

```yaml
type: custom:hgsmart-feeder-card
device_id: <your feeder's device id>
```

Everything else is optional and can also be set from the card editor:

| Option | Description |
| --- | --- |
| `title` | Replaces the device name in the header |
| `preset` | `compact`, `normal` (default) or `extended`, see below |
| `sections` | Your own list of sections, in order, replacing the preset's: `feed`, `supplies`, `schedule`, `today`, `events`, `settings` |
| `confirm_feed` | `true` to require a second tap on Feed within 3 seconds |
| `bowls` | Names for two-bowl feeders, e.g. `{left: Luna, right: Milo}`, shown in today's stats |

- `compact`: manual feeding, food and desiccant levels, and the schedule
- `normal`: adds today's stats with the latest events
- `extended`: adds all of today's events and the feeder settings

The card is built from [`frontend/`](frontend); after editing its sources, run
`npm ci && npm run build` there and commit the updated `feeder-card.js`.

## Example cards

All example cards use the S25D model, remember to replace any `s25d` occurrence with your device model (ie: `s30d`)

### Simple

<img width="460" alt="basic" src="https://github.com/user-attachments/assets/906b3d01-d9f9-42b4-b8e0-a98aa6fab370" />

**Required custom cards**: layout-cards, lovelace-mushroom, slider-button-card

<details>

<summary>Click here to see the card YAML</summary>

```yaml
type: custom:layout-card
layout_type: custom:vertical
cards:
  - type: custom:mushroom-title-card
    title: Cat Kibble
  - type: custom:layout-card
    layout_type: custom:grid-layout
    layout:
      grid-template-columns: 70% 30%
      padding: 0px
      margin: 0px
    cards:
      - type: custom:mushroom-entity-card
        entity: button.s25d_feed
        icon_color: accent
        tap_action:
          action: more-info
        hold_action:
          action: more-info
        double_tap_action:
          action: more-info
        name: Feed the beasts
        fill_container: false
      - type: custom:mushroom-number-card
        entity: number.s25d_manual_feed_portions
        name: Porzioni
        fill_container: false
        secondary_info: none
        layout: horizontal
        icon_type: none
        display_mode: buttons
        primary_info: none
  - type: custom:layout-card
    layout_type: custom:grid-layout
    layout:
      grid-template-columns: 35% 15% 50%
      padding: 0px
      margin: 0px;
    cards:
      - type: custom:mushroom-entity-card
        entity: sensor.s25d_desiccant_expiry
        name: Desiccant
        fill_container: true
      - show_name: false
        show_icon: true
        type: button
        entity: button.s25d_reset_desiccant
        icon: mdi:refresh
        theme: minimalist-desktop
      - type: custom:slider-button-card
        entity: number.s25d_set_food_remaining
        slider:
          direction: left-right
          background: solid
          use_percentage_bg_opacity: false
          show_track: true
          toggle_on_click: false
          force_square: false
        show_name: true
        show_state: true
        compact: true
        icon:
          show: true
          tap_action:
            action: more-info
          icon: mdi:cookie
        action_button:
          mode: toggle
          icon: mdi:power
          show: false
          show_spinner: true
          tap_action:
            action: toggle
        show_attribute: true
        name: Kibble
```

</details>

### Fully featured

<img  width="460" alt="full" src="https://github.com/user-attachments/assets/5e0df1ea-dfc9-4335-b68a-97180d19dc52" />

(thanks @sovanyio)

**Required custom cards**: layout-cards, lovelace-mushroom, slider-button-card, flex-table-card, bubble-card

<details>

<summary>Click here to see the card YAML</summary>

```yaml
type: custom:layout-card
layout_type: custom:vertical
cards:
  - type: custom:layout-card
    layout_type: custom:vertical
    layout:
      padding: 0px
      margin: 0px
    cards:
      - type: custom:mushroom-title-card
        title: Cat Feeder
      - type: custom:layout-card
        layout_type: custom:grid-layout
        layout:
          grid-template-columns: 70% 30%
          padding: 0px
          margin: 0px
        cards:
          - type: custom:mushroom-entity-card
            entity: button.s25d_feed
            icon_color: accent
            tap_action:
              action: more-info
            hold_action:
              action: more-info
            double_tap_action:
              action: more-info
            name: Feed the kitties
            fill_container: false
            primary_info: name
            secondary_info: last-changed
          - type: custom:mushroom-number-card
            entity: number.s25d_manual_feed_portions
            name: Portions
            fill_container: false
            secondary_info: none
            layout: horizontal
            icon_type: none
            display_mode: buttons
            primary_info: none
      - type: custom:layout-card
        layout_type: custom:grid-layout
        layout:
          grid-template-columns: 35% 15% 50%
          padding: 0px
          margin: 0px;
        cards:
          - type: custom:mushroom-entity-card
            entity: sensor.s25d_desiccant_expiry
            name: Desiccant
            fill_container: true
          - show_name: false
            show_icon: true
            type: button
            entity: button.s25d_reset_desiccant
            icon: mdi:refresh
            theme: minimalist-desktop
          - type: custom:slider-button-card
            entity: number.s25d_set_food_remaining
            slider:
              direction: left-right
              background: solid
              use_percentage_bg_opacity: false
              show_track: true
              toggle_on_click: false
              force_square: false
            show_name: true
            show_state: true
            compact: true
            icon:
              show: true
              tap_action:
                action: more-info
              icon: mdi:cookie
            action_button:
              mode: toggle
              icon: mdi:power
              show: false
              show_spinner: true
              tap_action:
                action: toggle
            show_attribute: true
            name: Kibble
      - type: custom:layout-card
        layout_type: custom:grid-layout
        layout:
          grid-template-columns: 50% 50%
          padding: 0px
          margin: 0px
        cards:
          - type: custom:mushroom-entity-card
            entity: switch.s25d_schedule_1_enabled
            icon: mdi:calendar-clock
            icon_color: green
            tap_action:
              action: navigate
              navigation_path: "#feeding-schedule"
            hold_action:
              action: navigate
              navigation_path: "#feeding-schedule"
            double_tap_action:
              action: navigate
              navigation_path: "#feeding-schedule"
            name: Edit Schedule
            fill_container: false
            primary_info: name
            secondary_info: none
          - type: custom:mushroom-entity-card
            entity: switch.s25d_schedule_1_enabled
            icon: mdi:cogs
            icon_color: purple
            tap_action:
              action: navigate
              navigation_path: "#feeding-settings"
            hold_action:
              action: navigate
              navigation_path: "#feeding-settings"
            double_tap_action:
              action: navigate
              navigation_path: "#feeding-settings"
            name: Device Settings
            fill_container: false
            primary_info: name
            secondary_info: none
  - type: custom:mushroom-title-card
    title: Feed log
  - type: custom:flex-table-card
    entities:
      - entity: sensor.s25d_today_s_events
    css:
      tr:has(td [data-bowl='right']): "background-color: light-dark(#e3f2fd, #0d47a1) !important;"
      tr:has(td [data-bowl='left']): "background-color: light-dark(#fff3e0, #e65100) !important;"
      tr:has(td [data-bowl='none']): "font-weight: bold;"
      th:nth-child(3): "display: none;"
      tr td:nth-child(3): "display: none;"
      td:nth-child(2): "padding: .5rem"
    columns:
      - name: Time
        data: events.createTime
        modify: >-
          (new Date(x.replace(' ',
          'T'))).toLocaleTimeString('it-IT').toLowerCase()
        align: right
      - name: Activity
        data: events.eventDesc
      - name: Code
        data: events.event
        modify: >
          (x == '1_10' && `<span data-bowl="right">${x}</span>`) || (x == '1_9'
          && `<span data-bowl="left">${x}</span>`) || (x == '1_1' && `<span
          data-bowl="none">${x}</span>`) || x
    strict: true
  - type: vertical-stack
    cards:
      - type: custom:bubble-card
        card_type: pop-up
        hash: "#feeding-schedule"
        button_type: name
        sub_button:
          main: []
          bottom: []
        show_header: false
      - type: custom:mushroom-title-card
        title: Feeding Schedule
      - type: custom:layout-card
        layout_type: custom:grid-layout
        layout:
          grid-template-columns: auto auto 1fr
        cards:
          - type: custom:mushroom-template-card
            entity: switch.s25d_schedule_1_enabled
            primary_info: none
            secondary_info: none
            icon: |
              {% if is_state(entity, 'on') %}
                mdi:paw
              {% else %}
                mdi:paw-off-outline
              {% endif %}
            color: |
              {% if is_state(entity, 'on') %}
                primary
              {% else %}
                disabled
              {% endif %}
          - type: custom:mushroom-template-card
            entity: number.s25d_schedule_1_portions
            icon: |
              {% if is_state('switch.25d_schedule_1_enabled', 'on') %}
                mdi:food
              {% else %}
                mdi:food-off-outline
              {% endif %}
            color: |
              {% if is_state('switch.s25d_schedule_1_enabled', 'on') %}
                primary
              {% else %}
                disabled
              {% endif %}
            badge_text: "{{ states(entity) }}"
            badge_color: |
              {% if is_state('switch.s25d_schedule_1_enabled', 'on') %}
                accent
              {% else %}
                disabled
              {% endif %}
          - type: custom:mushroom-template-card
            entity: time.s25d_schedule_1_time
            icon: |
              {% if is_state('switch.s25d_schedule_1_enabled', 'on') %}
                mdi:clock
              {% else %}
                mdi:clock-outline
              {% endif %}
            color: |
              {% if is_state('switch.s25d_schedule_1_enabled', 'on') %}
                primary
              {% else %}
                disabled
              {% endif %}
            primary: "{{ today_at(states(entity)).strftime('%-I:%M %p') | lower }}"
          - type: custom:mushroom-template-card
            entity: switch.s25d_schedule_2_enabled
            primary_info: none
            secondary_info: none
            icon: |
              {% if is_state(entity, 'on') %}
                mdi:paw
              {% else %}
                mdi:paw-off-outline
              {% endif %}
            color: |
              {% if is_state(entity, 'on') %}
                primary
              {% else %}
                disabled
              {% endif %}
          - type: custom:mushroom-template-card
            entity: number.s25d_schedule_2_portions
            icon: |
              {% if is_state('switch.s25d_schedule_2_enabled', 'on') %}
                mdi:food
              {% else %}
                mdi:food-off-outline
              {% endif %}
            color: |
              {% if is_state('switch.s25d_schedule_2_enabled', 'on') %}
                primary
              {% else %}
                disabled
              {% endif %}
            badge_text: "{{ states(entity) }}"
            badge_color: |
              {% if is_state('switch.s25d_schedule_2_enabled', 'on') %}
                accent
              {% else %}
                disabled
              {% endif %}
          - type: custom:mushroom-template-card
            entity: time.s25d_schedule_2_time
            icon: |
              {% if is_state('switch.s25d_schedule_2_enabled', 'on') %}
                mdi:clock
              {% else %}
                mdi:clock-outline
              {% endif %}
            color: |
              {% if is_state('switch.s25d_schedule_2_enabled', 'on') %}
                primary
              {% else %}
                disabled
              {% endif %}
            primary: "{{ today_at(states(entity)).strftime('%-I:%M %p') | lower }}"
          - type: custom:mushroom-template-card
            entity: switch.s25d_schedule_3_enabled
            primary_info: none
            secondary_info: none
            icon: |
              {% if is_state(entity, 'on') %}
                mdi:paw
              {% else %}
                mdi:paw-off-outline
              {% endif %}
            color: |
              {% if is_state(entity, 'on') %}
                primary
              {% else %}
                disabled
              {% endif %}
          - type: custom:mushroom-template-card
            entity: number.s25d_schedule_3_portions
            icon: |
              {% if is_state('switch.s25d_schedule_3_enabled', 'on') %}
                mdi:food
              {% else %}
                mdi:food-off-outline
              {% endif %}
            color: |
              {% if is_state('switch.s25d_schedule_3_enabled', 'on') %}
                primary
              {% else %}
                disabled
              {% endif %}
            badge_text: "{{ states(entity) }}"
            badge_color: |
              {% if is_state('switch.s25d_schedule_3_enabled', 'on') %}
                accent
              {% else %}
                disabled
              {% endif %}
          - type: custom:mushroom-template-card
            entity: time.s25d_schedule_3_time
            icon: |
              {% if is_state('switch.s25d_schedule_3_enabled', 'on') %}
                mdi:clock
              {% else %}
                mdi:clock-outline
              {% endif %}
            color: |
              {% if is_state('switch.s25d_schedule_3_enabled', 'on') %}
                primary
              {% else %}
                disabled
              {% endif %}
            primary: "{{ today_at(states(entity)).strftime('%-I:%M %p') | lower }}"
          - type: custom:mushroom-template-card
            entity: switch.s25d_schedule_4_enabled
            primary_info: none
            secondary_info: none
            icon: |
              {% if is_state(entity, 'on') %}
                mdi:paw
              {% else %}
                mdi:paw-off-outline
              {% endif %}
            color: |
              {% if is_state(entity, 'on') %}
                primary
              {% else %}
                disabled
              {% endif %}
          - type: custom:mushroom-template-card
            entity: number.s25d_schedule_4_portions
            icon: |
              {% if is_state('switch.s25d_schedule_4_enabled', 'on') %}
                mdi:food
              {% else %}
                mdi:food-off-outline
              {% endif %}
            color: |
              {% if is_state('switch.s25d_schedule_4_enabled', 'on') %}
                primary
              {% else %}
                disabled
              {% endif %}
            badge_text: "{{ states(entity) }}"
            badge_color: |
              {% if is_state('switch.s25d_schedule_4_enabled', 'on') %}
                accent
              {% else %}
                disabled
              {% endif %}
          - type: custom:mushroom-template-card
            entity: time.s25d_schedule_4_time
            icon: |
              {% if is_state('switch.s25d_schedule_4_enabled', 'on') %}
                mdi:clock
              {% else %}
                mdi:clock-outline
              {% endif %}
            color: |
              {% if is_state('switch.s25d_schedule_4_enabled', 'on') %}
                primary
              {% else %}
                disabled
              {% endif %}
            primary: "{{ today_at(states(entity)).strftime('%-I:%M %p') | lower }}"
          - type: custom:mushroom-template-card
            entity: switch.s25d_schedule_5_enabled
            primary_info: none
            secondary_info: none
            icon: |
              {% if is_state(entity, 'on') %}
                mdi:paw
              {% else %}
                mdi:paw-off-outline
              {% endif %}
            color: |
              {% if is_state(entity, 'on') %}
                primary
              {% else %}
                disabled
              {% endif %}
          - type: custom:mushroom-template-card
            entity: number.s25d_schedule_5_portions
            icon: |
              {% if is_state('switch.s25d_schedule_5_enabled', 'on') %}
                mdi:food
              {% else %}
                mdi:food-off-outline
              {% endif %}
            color: |
              {% if is_state('switch.s25d_schedule_5_enabled', 'on') %}
                primary
              {% else %}
                disabled
              {% endif %}
            badge_text: "{{ states(entity) }}"
            badge_color: |
              {% if is_state('switch.s25d_schedule_5_enabled', 'on') %}
                accent
              {% else %}
                disabled
              {% endif %}
          - type: custom:mushroom-template-card
            entity: time.s25d_schedule_5_time
            icon: |
              {% if is_state('switch.s25d_schedule_5_enabled', 'on') %}
                mdi:clock
              {% else %}
                mdi:clock-outline
              {% endif %}
            color: |
              {% if is_state('switch.s25d_schedule_5_enabled', 'on') %}
                primary
              {% else %}
                disabled
              {% endif %}
            primary: "{{ today_at(states(entity)).strftime('%-I:%M %p') | lower }}"
          - type: custom:mushroom-template-card
            entity: switch.s25d_schedule_6_enabled
            primary_info: none
            secondary_info: none
            icon: |
              {% if is_state(entity, 'on') %}
                mdi:paw
              {% else %}
                mdi:paw-off-outline
              {% endif %}
            color: |
              {% if is_state(entity, 'on') %}
                primary
              {% else %}
                disabled
              {% endif %}
          - type: custom:mushroom-template-card
            entity: number.s25d_schedule_6_portions
            icon: |
              {% if is_state('switch.s25d_schedule_6_enabled', 'on') %}
                mdi:food
              {% else %}
                mdi:food-off-outline
              {% endif %}
            color: |
              {% if is_state('switch.s25d_schedule_6_enabled', 'on') %}
                primary
              {% else %}
                disabled
              {% endif %}
            badge_text: "{{ states(entity) }}"
            badge_color: |
              {% if is_state('switch.s25d_schedule_6_enabled', 'on') %}
                accent
              {% else %}
                disabled
              {% endif %}
          - type: custom:mushroom-template-card
            entity: time.s25d_schedule_6_time
            icon: |
              {% if is_state('switch.s25d_schedule_6_enabled', 'on') %}
                mdi:clock
              {% else %}
                mdi:clock-outline
              {% endif %}
            color: |
              {% if is_state('switch.s25d_schedule_6_enabled', 'on') %}
                primary
              {% else %}
                disabled
              {% endif %}
            primary: "{{ today_at(states(entity)).strftime('%-I:%M %p') | lower }}"
  - type: vertical-stack
    cards:
      - type: custom:bubble-card
        card_type: pop-up
        hash: "#feeding-settings"
        button_type: name
        sub_button:
          main: []
          bottom: []
        show_header: false
      - type: custom:mushroom-title-card
        title: Device Settings
      - type: custom:layout-card
        layout_type: custom:grid-layout
        layout:
          grid-template-columns: 35% 65%
          padding: 0px
          margin: 0px
        cards:
          - type: custom:mushroom-entity-card
            entity: switch.s25d_button_lockout
            layout: horizontal
            name: Child Lock
          - type: custom:mushroom-select-card
            entity: select.s25d_meal_call_sound
            name: Meal Call
            layout: horizontal
            secondary_info: none
      - type: custom:mushroom-title-card
        title: Device Status
      - type: custom:layout-card
        layout_type: custom:grid-layout
        layout:
          grid-template-columns: 50% 50%
          padding: 0px
          margin: 0px
        cards:
          - type: custom:mushroom-entity-card
            entity: binary_sensor.s25d_battery_backup
            name: Battery Backup
          - type: custom:mushroom-entity-card
            entity: sensor.s25d_battery
            name: Battery Level
            icon_color: green
          - type: custom:mushroom-entity-card
            entity: sensor.s25d_desiccant_expiry
            name: Dessicant Remaining
          - type: custom:mushroom-entity-card
            entity: binary_sensor.s25d_online
            name: Online
title: Kibble
```

</details>

## Installation

### HACS (Recommended)

1. Open HACS in Home Assistant
2. Go to "Integrations"
3. Search for "HGSmart Pet Feeder"
4. Click "Download"
5. Restart Home Assistant

### Configuration

1. Go to Settings > Devices & Services
2. Click "Add Integration"
3. Search for "HGSmart Pet Feeder"
4. Enter your HGSmart account credentials
5. Configure the update interval (default: 15 seconds)


## Questions

### Is this vibe-coded?

Quite a bit, yes. I'm sorry about that, but I have little expertise with Python and HASS API. Most of my work was reverse-engineer the API from the Flutter-based Android app and review the code Claude wrote.

### How does the authentication works?

HG APIs are authenticated via a OAuth2-looking protocol: username+password are exchanged once for an access token and refresh token, and whenever the access token expires, the refresh token is used to get a new one. 

Note that the password is not stored, so you might have to re-authenticate once in a long while. Not sure when, as my refresh token is yet to expire (if ever).

### Can I trust this integration?

As much as you can trust any random repository on the internet, I guess. I wrote it for me, and it works fine. I swear don't care about stealing your credentials and feeding your cats when you are not looking.

### Can you support more models?

Probably, since the API looks generic enough to work with more models with little to no changes. Let me know you'd like to help me add support for more models.

## Tests

In a Python 3.14 virtual environment, run:

```sh
python -m pip install -r requirements-test.txt
python -m pytest
```

## License

This integration is provided as-is for personal use. It is not affiliated with or endorsed by HoneyGuardian/HoneyGuaridan/HoneyGuaridian/HGSmart.

