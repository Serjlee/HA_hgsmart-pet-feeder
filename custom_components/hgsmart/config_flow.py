"""Config flow for HGSmart Pet Feeder integration."""
import logging
from typing import Any

import aiohttp
import voluptuous as vol
from homeassistant import config_entries
from homeassistant.config_entries import ConfigFlowResult
from homeassistant.const import CONF_PASSWORD, CONF_USERNAME
from homeassistant.data_entry_flow import AbortFlow
from homeassistant.helpers.aiohttp_client import async_get_clientsession

from .api import HGSmartApiClient
from .const import (
    CONF_COMPENSATE_TIMEZONE_OFFSET,
    CONF_REFRESH_TOKEN,
    CONF_UPDATE_INTERVAL,
    DEFAULT_UPDATE_INTERVAL,
    DOMAIN,
)
from .helpers import is_supported_model

_LOGGER = logging.getLogger(__name__)

STEP_USER_DATA_SCHEMA = vol.Schema(
    {
        vol.Required(CONF_USERNAME): str,
        vol.Required(CONF_PASSWORD): str,
        vol.Required(CONF_UPDATE_INTERVAL, default=DEFAULT_UPDATE_INTERVAL): vol.All(
            int, vol.Range(min=1, max=1440)
        ),
    }
)


class HGSmartConfigFlow(config_entries.ConfigFlow, domain=DOMAIN):
    """Handle a config flow for HGSmart Pet Feeder."""

    VERSION = 2

    def __init__(self) -> None:
        """Initialize the config flow."""
        self._reauth_entry: config_entries.ConfigEntry | None = None
        self._pending_entry: dict[str, Any] | None = None
        self._unsupported: list[str] = []

    @staticmethod
    def async_get_options_flow(
        config_entry: config_entries.ConfigEntry,
    ) -> config_entries.OptionsFlow:
        """Get the options flow for this handler."""
        return HGSmartOptionsFlow()

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Handle the initial step."""
        errors: dict[str, str] = {}

        if user_input is not None:
            username = user_input[CONF_USERNAME]
            password = user_input[CONF_PASSWORD]

            api = HGSmartApiClient(
                username, password, session=async_get_clientsession(self.hass)
            )

            try:
                if await api.login():
                    devices = await api.get_devices()

                    if devices:
                        await self.async_set_unique_id(username.lower())
                        self._abort_if_unique_id_configured()

                        # Store username, refresh_token, and update_interval (NOT password)
                        self._pending_entry = {
                            "title": f"HGSmart ({username})",
                            "data": {
                                CONF_USERNAME: username,
                                CONF_REFRESH_TOKEN: api.refresh_token,
                                CONF_UPDATE_INTERVAL: user_input[CONF_UPDATE_INTERVAL],
                            },
                        }
                        self._unsupported = [
                            f"{d.get('name', d.get('deviceId', '?'))} ({d.get('type', 'unknown')})"
                            for d in devices
                            if not is_supported_model(d)
                        ]
                        if self._unsupported:
                            return await self.async_step_unsupported_models()
                        return self.async_create_entry(**self._pending_entry)
                    else:
                        errors["base"] = "no_devices"
                else:
                    errors["base"] = "invalid_auth"
            except aiohttp.ClientError:
                _LOGGER.exception("Connection error during login")
                errors["base"] = "cannot_connect"
            except TimeoutError:
                _LOGGER.exception("Timeout during login")
                errors["base"] = "cannot_connect"
            except AbortFlow:
                raise
            except Exception:  # pylint: disable=broad-except
                _LOGGER.exception("Unexpected exception during login")
                errors["base"] = "unknown"

        return self.async_show_form(
            step_id="user",
            data_schema=STEP_USER_DATA_SCHEMA,
            errors=errors,
        )

    async def async_step_unsupported_models(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Warn about untested models and let the user continue anyway."""
        if user_input is not None:
            return self.async_create_entry(**self._pending_entry)

        return self.async_show_form(
            step_id="unsupported_models",
            description_placeholders={
                "devices": "\n".join(f"- {d}" for d in self._unsupported)
            },
        )

    async def async_step_reauth(
        self, _entry_data: dict[str, Any]
    ) -> ConfigFlowResult:
        """Handle reauth when credentials are invalid."""
        self._reauth_entry = self._get_reauth_entry()
        return await self.async_step_reauth_confirm()

    async def async_step_reauth_confirm(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Confirm reauth and provide new credentials."""
        errors: dict[str, str] = {}

        username = self._reauth_entry.data[CONF_USERNAME]

        if user_input is not None:
            password = user_input[CONF_PASSWORD]

            api = HGSmartApiClient(
                username, password, session=async_get_clientsession(self.hass)
            )
            try:
                if await api.login():
                    devices = await api.get_devices()
                    if devices:
                        # Update with new refresh token (NOT password)
                        return self.async_update_reload_and_abort(
                            self._reauth_entry,
                            data_updates={
                                CONF_REFRESH_TOKEN: api.refresh_token,
                            },
                        )
                    else:
                        errors["base"] = "no_devices"
                else:
                    errors["base"] = "invalid_auth"
            except aiohttp.ClientError:
                _LOGGER.exception("Connection error during reauth")
                errors["base"] = "cannot_connect"
            except TimeoutError:
                _LOGGER.exception("Timeout during reauth")
                errors["base"] = "cannot_connect"
            except Exception:  # pylint: disable=broad-except
                _LOGGER.exception("Unexpected exception during reauth")
                errors["base"] = "unknown"

        return self.async_show_form(
            step_id="reauth_confirm",
            data_schema=vol.Schema(
                {
                    vol.Required(CONF_PASSWORD): str,
                }
            ),
            description_placeholders={"username": username},
            errors=errors,
        )


class HGSmartOptionsFlow(config_entries.OptionsFlow):
    """Handle options flow for HGSmart Pet Feeder."""

    async def async_step_init(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Manage the options."""
        if user_input is not None:
            return self.async_create_entry(title="", data=user_input)

        # Get current update interval from config entry data or options
        current_interval = self.config_entry.options.get(
            CONF_UPDATE_INTERVAL,
            self.config_entry.data.get(CONF_UPDATE_INTERVAL, DEFAULT_UPDATE_INTERVAL)
        )

        return self.async_show_form(
            step_id="init",
            data_schema=vol.Schema(
                {
                    vol.Required(CONF_UPDATE_INTERVAL, default=current_interval): vol.All(
                        int, vol.Range(min=1, max=1440)
                    ),
                    vol.Required(
                        CONF_COMPENSATE_TIMEZONE_OFFSET,
                        default=self.config_entry.options.get(
                            CONF_COMPENSATE_TIMEZONE_OFFSET, False
                        ),
                    ): bool,
                }
            ),
        )
