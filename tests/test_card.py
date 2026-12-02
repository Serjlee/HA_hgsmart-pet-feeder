"""Test serving the Lovelace card."""

from unittest.mock import AsyncMock, MagicMock, patch

from homeassistant.setup import async_setup_component

from custom_components.hgsmart import CARD_PATH, CARD_URL
from custom_components.hgsmart.const import DOMAIN


async def test_card_served_with_frontend(hass) -> None:
    hass.config.components.add("frontend")
    hass.http = MagicMock(async_register_static_paths=AsyncMock())

    with patch("custom_components.hgsmart.add_extra_js_url") as add_js:
        assert await async_setup_component(hass, DOMAIN, {})

    [static] = hass.http.async_register_static_paths.call_args.args[0]
    assert (static.url_path, static.path) == (CARD_URL, str(CARD_PATH))
    assert add_js.call_args.args[1].startswith(f"{CARD_URL}?v=")
