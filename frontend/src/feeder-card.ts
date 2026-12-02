import { LitElement, html, nothing, unsafeCSS } from "lit";
import styles from "./feeder-card.css";

interface HassEntity {
  entity_id: string;
  state: string;
  attributes: Record<string, any>;
}

interface HomeAssistant {
  states: Record<string, HassEntity>;
  entities: Record<string, { entity_id: string; device_id?: string; platform?: string }>;
  devices: Record<string, { name: string | null; name_by_user: string | null }>;
  callService(domain: string, service: string, data: Record<string, unknown>): Promise<unknown>;
  callWS<T>(msg: Record<string, unknown>): Promise<T>;
  formatEntityState(stateObj: HassEntity): string;
}

const PRESETS = ["compact", "normal", "extended"] as const;

interface CardConfig {
  device_id: string;
  preset?: (typeof PRESETS)[number];
}

// Keys are unique_id suffixes, so renaming entities doesn't break the card
const STATUS_KEYS = ["online", "battery_level", "lid"];
const STAT_LABELS: Record<string, string> = {
  eating_count: "Meals",
  eating_duration: "Eating time",
  left_eating_count: "Left meals",
  left_eating_duration: "Left eating time",
  right_eating_count: "Right meals",
  right_eating_duration: "Right eating time",
  last_meal_duration: "Last meal",
  last_scheduled_feed: "Last scheduled feed",
  last_manual_feed: "Last manual feed",
};
const MAX_EVENTS = 5;

class HGSmartFeederCard extends LitElement {
  static properties = {
    hass: { attribute: false },
    _config: { state: true },
    _keys: { state: true },
  };

  declare hass: HomeAssistant;
  declare _config: CardConfig;
  declare _keys?: Record<string, string>;
  private _resolvedFor?: string;

  static getConfigForm() {
    return {
      schema: [
        { name: "device_id", required: true, selector: { device: { integration: "hgsmart" } } },
        {
          name: "preset",
          selector: {
            select: {
              mode: "dropdown",
              options: PRESETS.map((p) => ({ value: p, label: p[0].toUpperCase() + p.slice(1) })),
            },
          },
        },
      ],
      computeLabel: (s: { name: string }) => ({ device_id: "Feeder", preset: "Layout" })[s.name],
    };
  }

  static getStubConfig(hass: HomeAssistant): CardConfig {
    const entity = Object.values(hass.entities).find((e) => e.platform === "hgsmart" && e.device_id);
    return { device_id: entity?.device_id ?? "" };
  }

  setConfig(config: CardConfig) {
    if (!config.device_id) throw new Error("Select a feeder");
    if (config.preset && !PRESETS.includes(config.preset)) {
      throw new Error(`preset must be one of: ${PRESETS.join(", ")}`);
    }
    this._config = config;
  }

  protected willUpdate() {
    if (this.hass && this._resolvedFor !== this._config.device_id) {
      this._resolvedFor = this._config.device_id;
      this._keys = undefined;
      this._resolveKeys(this._config.device_id);
    }
  }

  private async _resolveKeys(deviceId: string) {
    const entityIds = Object.values(this.hass.entities)
      .filter((e) => e.device_id === deviceId)
      .map((e) => e.entity_id);
    const entries = await this.hass.callWS<Record<string, { unique_id: string } | null>>({
      type: "config/entity_registry/get_entries",
      entity_ids: entityIds,
    });
    // unique_id is "<cloud id>_<key>", and every feeder has a "feed" button
    const feed = Object.values(entries).find((e) => e?.unique_id.endsWith("_feed"));
    const prefix = feed ? feed.unique_id.slice(0, -"feed".length) : "";
    const keys: Record<string, string> = {};
    for (const [entityId, entry] of Object.entries(entries)) {
      if (entry?.unique_id.startsWith(prefix)) keys[entry.unique_id.slice(prefix.length)] = entityId;
    }
    if (this._resolvedFor === deviceId) this._keys = keys;
  }

  private _state(key: string): HassEntity | undefined {
    const entityId = this._keys?.[key];
    return entityId ? this.hass.states[entityId] : undefined;
  }

  private _call(domain: string, service: string, key: string, data: Record<string, unknown> = {}) {
    this.hass.callService(domain, service, { entity_id: this._keys![key], ...data });
  }

  private _moreInfo(key: string) {
    this.dispatchEvent(
      new CustomEvent("hass-more-info", {
        detail: { entityId: this._keys![key] },
        bubbles: true,
        composed: true,
      }),
    );
  }

  protected render() {
    if (!this.hass || !this._config) return nothing;
    const device = this.hass.devices[this._config.device_id];
    if (!device) return html`<ha-card><div class="content">Feeder not found</div></ha-card>`;

    const level = PRESETS.indexOf(this._config.preset ?? "normal");
    return html`<ha-card>
      <div class="header">
        <span class="title">${device.name_by_user ?? device.name}</span>
        ${this._keys ? this._status() : nothing}
      </div>
      ${this._keys
        ? html`<div class="content">
            ${this._supplies()} ${this._feed()}
            ${level >= 1 ? html`${this._schedule()} ${this._today(level >= 2 ? Infinity : MAX_EVENTS)}` : nothing}
            ${level >= 2 ? this._settings() : nothing}
          </div>`
        : nothing}
    </ha-card>`;
  }

  private _status() {
    const charging = this._state("battery_charging")?.state === "on";
    return html`<div class="chips">
      ${STATUS_KEYS.filter((k) => this._state(k)).map((k) => {
        const s = this._state(k)!;
        return html`<button class="chip" title=${s.attributes.friendly_name} @click=${() => this._moreInfo(k)}>
          <ha-state-icon .hass=${this.hass} .stateObj=${s}></ha-state-icon>
          ${this.hass.formatEntityState(s)}
          ${k === "battery_level" && charging ? html`<ha-icon icon="mdi:flash"></ha-icon>` : nothing}
        </button>`;
      })}
    </div>`;
  }

  // A labelled line: icon and name open the entity's dialog, controls go on the right
  private _row(key: string, label: string, controls: unknown) {
    const s = this._state(key);
    if (!s) return nothing;
    return html`<div class="row">
      <button class="name" @click=${() => this._moreInfo(key)}>
        <ha-state-icon .hass=${this.hass} .stateObj=${s}></ha-state-icon>
        ${label}
      </button>
      ${controls}
    </div>`;
  }

  private _supplies() {
    const food = this._state("set_food_remaining");
    const desiccant = this._state("desiccant_expiry");
    return html`
      ${food
        ? this._row(
            "set_food_remaining",
            "Food",
            html`<input
                type="range"
                min="0"
                max="100"
                .value=${food.state}
                @change=${(e: Event) =>
                  this._call("number", "set_value", "set_food_remaining", {
                    value: (e.target as HTMLInputElement).value,
                  })}
              />
              <span class="value">${this.hass.formatEntityState(food)}</span>`,
          )
        : nothing}
      ${desiccant
        ? this._row(
            "desiccant_expiry",
            "Desiccant",
            html`<span class="value">${this.hass.formatEntityState(desiccant)}</span>
              <button class="action" @click=${() => this._call("button", "press", "reset_desiccant")}>
                Reset
              </button>`,
          )
        : nothing}
    `;
  }

  private _feed() {
    const portions = this._state("manual_feed_portions");
    if (!portions) return nothing;
    return this._row(
      "manual_feed_portions",
      "Portions",
      html`${this._numberInput("manual_feed_portions", portions)}
        <button class="action primary" @click=${() => this._call("button", "press", "feed")}>Feed</button>`,
    );
  }

  private _schedule() {
    const slots = Object.keys(this._keys!)
      .map((k) => /^schedule_(\d+)_time$/.exec(k)?.[1])
      .filter((s): s is string => s !== undefined)
      .sort((a, b) => Number(a) - Number(b));
    if (!slots.length) return nothing;
    return html`<h3>Schedule</h3>
      ${slots.map((slot) => {
        const time = this._state(`schedule_${slot}_time`);
        const enabled = this._state(`schedule_${slot}_enabled`);
        const portions = this._state(`schedule_${slot}_portions`);
        const days: string[] | undefined = enabled?.attributes.days;
        return html`<div class="row meal ${enabled?.state === "on" ? "" : "off"}">
          <ha-switch
            .checked=${enabled?.state === "on"}
            @change=${() => this._call("switch", "toggle", `schedule_${slot}_enabled`)}
          ></ha-switch>
          <input
            type="time"
            .value=${time?.state.includes(":") ? time.state.slice(0, 5) : ""}
            @change=${(e: Event) =>
              this._call("time", "set_value", `schedule_${slot}_time`, {
                time: `${(e.target as HTMLInputElement).value}:00`,
              })}
          />
          <span class="days">${days?.map((d) => d[0].toUpperCase() + d.slice(1)).join(" ")}</span>
          ${portions ? this._numberInput(`schedule_${slot}_portions`, portions) : nothing}
        </div>`;
      })}`;
  }

  private _today(maxEvents: number) {
    const stats = Object.keys(STAT_LABELS).filter((k) => this._state(k));
    const events: { createTime?: string; eventDesc?: string }[] =
      this._state("today_events")?.attributes.events ?? [];
    return html`<h3>Today</h3>
      <div class="stats">
        ${stats.map(
          (k) => html`<button class="stat" @click=${() => this._moreInfo(k)}>
            <span class="stat-value">${this.hass.formatEntityState(this._state(k)!)}</span>
            <span class="stat-label">${STAT_LABELS[k]}</span>
          </button>`,
        )}
      </div>
      ${events.slice(0, maxEvents).map(
        (e) => html`<div class="event">
          <span class="time">${e.createTime?.split(" ").pop()}</span>${e.eventDesc}
        </div>`,
      )}`;
  }

  private _settings() {
    const lockout = this._state("button_lockout");
    const sound = this._state("meal_call_sound");
    if (!lockout && !sound) return nothing;
    return html`<h3>Settings</h3>
      ${this._row(
        "button_lockout",
        "Button lockout",
        html`<ha-switch
          .checked=${lockout?.state === "on"}
          @change=${() => this._call("switch", "toggle", "button_lockout")}
        ></ha-switch>`,
      )}
      ${this._row(
        "meal_call_sound",
        "Meal call",
        html`<select
          @change=${(e: Event) =>
            this._call("select", "select_option", "meal_call_sound", {
              option: (e.target as HTMLSelectElement).value,
            })}
        >
          ${(sound?.attributes.options ?? []).map(
            (o: string) => html`<option .value=${o} ?selected=${o === sound?.state}>${o}</option>`,
          )}
        </select>`,
      )}`;
  }

  private _numberInput(key: string, stateObj: HassEntity) {
    const { min, max, step } = stateObj.attributes;
    return html`<input
      type="number"
      .value=${stateObj.state}
      min=${min}
      max=${max}
      step=${step}
      @change=${(e: Event) =>
        this._call("number", "set_value", key, { value: (e.target as HTMLInputElement).value })}
    />`;
  }

  static styles = unsafeCSS(styles);
}

customElements.define("hgsmart-feeder-card", HGSmartFeederCard);

((window as any).customCards ??= []).push({
  type: "hgsmart-feeder-card",
  name: "HGSmart Pet Feeder",
  description: "Status, manual feeding and schedule for an HGSmart feeder",
  preview: true,
});
