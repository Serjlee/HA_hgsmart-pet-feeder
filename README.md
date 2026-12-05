# HGSmart Pet Feeder Integration for Home Assistant

A custom Home Assistant integration for Honey Guardian/Guaridan/Guaridian S30D/S25D/SF35D Pet Feeders, providing a replacement for the (horrid) HGSmart app.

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

The integration comes with its own card. Add it from **Add card → HGSmart
Pet Feeder**, then pick which sections to show and in what order. It can be
just a feed button or everything at once:

<table>
<tr>
<td valign="top"><img width="380" alt="Compact card with only the feed button" src="docs/images/card-compact.png" /></td>
<td valign="top"><img width="380" alt="Card with every section" src="docs/images/card-full.png" /></td>
</tr>
<tr>
<td valign="top">

```yaml
type: custom:hgsmart-feeder-card
device_id: <device id>
sections: [feed]
```

</td>
<td valign="top">

```yaml
type: custom:hgsmart-feeder-card
device_id: <device id>
sections: [today, feed, schedule,
  supplies, progress, settings]
```

</td>
</tr>
</table>

**Edit** opens the feeding schedule right in the card:

<img width="380" alt="Editing the schedule from the card" src="docs/images/card-schedule.png" />

| Option | Description |
| --- | --- |
| `sections` | Any of `feed`, `progress`, `supplies`, `lid` (SF35), `schedule`, `today`, `events`, `settings`, in the order given. Default: `feed`, `progress`, `supplies`, `schedule` |
| `title` | Header text, the device name by default |
| `icon` | Header icon, `mdi:paw` by default |
| `confirm_feed` | `true` to require a second tap on Feed within 3 seconds |
| `bowls` | Names for two-bowl feeders, e.g. `{left: Luna, right: Milo}` |

All options are also in the card editor. The card is built from
[`frontend/`](frontend): after changing it, run `npm ci && npm run build` there
and commit the updated `feeder-card.dist.js`.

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

## Timezone compensation

The feeder keeps its schedules in UTC, so meals move by an hour when daylight
saving time starts or ends. Turn on **Automatically compensate for timezone
offset changes** in the integration's **Configure** options and the
integration shifts the schedules whenever Home Assistant's UTC offset changes.

The schedules you have when you turn it on are taken as correct, so fix any
meal times that have already moved first. Corrections need the HGSmart cloud
to be reachable; until one goes through, the feeder keeps the old times. Don't
edit schedules in the HGSmart app while a correction is pending.

## Custom meal-call sound (S30D only)

The `hgsmart.upload_sound` action takes an audio file from Home Assistant
media, converts it, trims it to 10 seconds and installs it on the feeder.
The transfer happens on your LAN, so Home Assistant and the feeder must be on
the same network. If the feeder's IP isn't detected, put it in **Host**.
**Volume** goes up to 200%; above 100% a limiter avoids clipping.
`hgsmart.mute_meal_call` makes scheduled meals silent.

Protocol notes are in [docs/audio-upload-protocol.md](docs/audio-upload-protocol.md),
and [`tools/upload_sound.py`](tools/README.md) uploads a sound without Home
Assistant.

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

