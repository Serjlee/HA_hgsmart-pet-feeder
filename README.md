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

## Dashboard card

The integration ships a card with status, manual feeding, the feeding schedule
and today's activity. Add it from **Add card → HGSmart Pet Feeder**.

<p>
  <img width="400" alt="Feeder card, light theme" src="docs/images/card-light.png" />
  <img width="400" alt="Feeder card, dark theme" src="docs/images/card-dark.png" />
</p>

Tap **Edit** to change the feeding schedule right from the card:

<img width="400" alt="Feeder card editing the schedule" src="docs/images/card-schedule.png" />

Or add it in YAML:

```yaml
type: custom:hgsmart-feeder-card
device_id: <your feeder's device id>
```

Everything else is optional and can also be set from the card editor:

| Option | Description |
| --- | --- |
| `title` | Replaces the device name in the header |
| `icon` | Header icon, `mdi:paw` by default |
| `sections` | Sections to show, in order: `feed`, `progress`, `supplies`, `lid` (SF35), `schedule`, `today`, `events`, `settings`. Defaults to `feed`, `progress`, `supplies` and `schedule` |
| `confirm_feed` | `true` to require a second tap on Feed within 3 seconds |
| `bowls` | Names for two-bowl feeders, e.g. `{left: Luna, right: Milo}`, shown in today's stats |

You can add, remove or reorder sections from the card editor.

The card is built from [`frontend/`](frontend); after editing its sources, run
`npm ci && npm run build` there and commit the updated `feeder-card.dist.js`.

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

