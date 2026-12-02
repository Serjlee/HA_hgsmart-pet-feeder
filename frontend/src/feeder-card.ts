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

const SECTIONS = ["feed", "supplies", "schedule", "today", "events", "settings"] as const;
type Section = (typeof SECTIONS)[number];
const SECTION_LABELS: Record<Section, string> = {
  feed: "Manual feed",
  supplies: "Food and desiccant",
  schedule: "Schedule",
  today: "Today's stats",
  events: "Today's events",
  settings: "Settings",
};
const PRESETS = {
  compact: ["feed", "supplies", "schedule"],
  normal: ["feed", "supplies", "schedule", "today", "events"],
  extended: ["feed", "supplies", "schedule", "today", "events", "settings"],
} satisfies Record<string, Section[]>;
type Preset = keyof typeof PRESETS;

interface CardConfig {
  device_id: string;
  title?: string;
  preset?: Preset;
  sections?: Section[];
  confirm_feed?: boolean;
  bowls?: { left?: string; right?: string };
}

// Keys are unique_id suffixes, so renaming entities doesn't break the card
const STATUS_KEYS = ["online", "lid", "battery_level"];
// The icon alone tells their state, so the text goes into the tooltip
const ICON_ONLY_KEYS = new Set(["online", "lid"]);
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
const CONFIRM_TIMEOUT_MS = 3000;
const WEEKDAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

class HGSmartFeederCard extends LitElement {
  static properties = {
    hass: { attribute: false },
    _config: { state: true },
    _keys: { state: true },
    _scheduleOpen: { state: true },
    _confirming: { state: true },
  };

  declare hass: HomeAssistant;
  declare _config: CardConfig;
  declare _keys?: Record<string, string>;
  declare _scheduleOpen: boolean;
  declare _confirming: boolean;
  private _resolvedFor?: string;
  private _confirmTimer?: number;

  static getConfigForm() {
    return {
      schema: [
        { name: "device_id", required: true, selector: { device: { integration: "hgsmart" } } },
        { name: "title", selector: { text: {} } },
        {
          name: "preset",
          selector: {
            select: {
              mode: "dropdown",
              options: Object.keys(PRESETS).map((p) => ({ value: p, label: p[0].toUpperCase() + p.slice(1) })),
            },
          },
        },
        {
          name: "sections",
          selector: {
            select: {
              multiple: true,
              reorder: true,
              options: SECTIONS.map((s) => ({ value: s, label: SECTION_LABELS[s] })),
            },
          },
        },
        { name: "confirm_feed", selector: { boolean: {} } },
        {
          type: "expandable",
          name: "bowls",
          title: "Bowl names (two-bowl feeders)",
          schema: [
            { name: "left", selector: { text: {} } },
            { name: "right", selector: { text: {} } },
          ],
        },
      ],
      computeLabel: (s: { name: string }) =>
        ({
          device_id: "Feeder",
          title: "Title",
          preset: "Layout",
          sections: "Sections",
          confirm_feed: "Tap Feed twice to feed",
          left: "Left bowl",
          right: "Right bowl",
        })[s.name],
      computeHelper: (s: { name: string }) =>
        s.name === "sections" ? "Replaces the layout's sections, in this order. Leave empty to follow the layout" : undefined,
    };
  }

  static getStubConfig(hass: HomeAssistant): CardConfig {
    const entity = Object.values(hass.entities).find((e) => e.platform === "hgsmart" && e.device_id);
    return { device_id: entity?.device_id ?? "" };
  }

  setConfig(config: CardConfig) {
    if (!config.device_id) throw new Error("Select a feeder");
    if (config.preset && !(config.preset in PRESETS)) {
      throw new Error(`preset must be one of: ${Object.keys(PRESETS).join(", ")}`);
    }
    const unknown = config.sections?.filter((s) => !SECTIONS.includes(s));
    if (unknown?.length) {
      throw new Error(`Unknown sections: ${unknown.join(", ")}. Use: ${SECTIONS.join(", ")}`);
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

    const preset = this._config.preset ?? "normal";
    const sections: Record<Section, () => unknown> = {
      feed: () => this._feed(),
      supplies: () => this._supplies(),
      schedule: () => this._schedule(),
      today: () => this._today(),
      events: () => this._events(preset === "extended" ? Infinity : MAX_EVENTS),
      settings: () => this._settings(),
    };
    return html`<ha-card>
      <div class="header">
        <span class="title">${this._config.title || (device.name_by_user ?? device.name)}</span>
        ${this._keys ? this._status() : nothing}
      </div>
      ${this._keys
        ? html`<div class="content">
            ${(this._config.sections?.length ? this._config.sections : PRESETS[preset]).map((s) => sections[s]())}
          </div>`
        : nothing}
    </ha-card>`;
  }

  private _status() {
    const charging = this._state("battery_charging")?.state === "on";
    return html`<div class="chips">
      ${STATUS_KEYS.filter((k) => this._state(k)).map((k) => {
        const s = this._state(k)!;
        const text = this.hass.formatEntityState(s);
        const iconOnly = ICON_ONLY_KEYS.has(k);
        return html`<button
          class="chip ${iconOnly ? "icon" : ""} ${k === "online" && s.state !== "on" ? "alert" : ""}"
          title="${s.attributes.friendly_name}: ${text}"
          aria-label="${s.attributes.friendly_name}: ${text}"
          @click=${() => this._moreInfo(k)}
        >
          <ha-state-icon .hass=${this.hass} .stateObj=${s}></ha-state-icon>
          ${iconOnly ? nothing : text}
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
        <button class="action primary" @click=${this._pressFeed}>
          ${this._confirming ? "Confirm" : "Feed"}
        </button>`,
    );
  }

  private _pressFeed() {
    clearTimeout(this._confirmTimer);
    if (this._config.confirm_feed && !this._confirming) {
      this._confirming = true;
      this._confirmTimer = window.setTimeout(() => (this._confirming = false), CONFIRM_TIMEOUT_MS);
      return;
    }
    this._confirming = false;
    this._call("button", "press", "feed");
  }

  private _schedule() {
    const slots = Object.keys(this._keys!)
      .map((k) => /^schedule_(\d+)_time$/.exec(k)?.[1])
      .filter((s): s is string => s !== undefined)
      .sort((a, b) => Number(a) - Number(b));
    if (!slots.length) return nothing;
    const active = slots.filter((slot) => this._state(`schedule_${slot}_enabled`)?.state === "on");
    const next = this._nextMeal(active);
    const toggle = () => (this._scheduleOpen = !this._scheduleOpen);
    return html`<div class="row">
        <button class="name" @click=${toggle}>
          <ha-icon icon="mdi:calendar-clock"></ha-icon>
          Schedule
        </button>
        <span class="value">${active.length} active${next ? ` · next ${next}` : ""}</span>
        <button class="action" aria-expanded=${String(!!this._scheduleOpen)} @click=${toggle}>
          ${this._scheduleOpen ? "Done" : "Edit"}
        </button>
      </div>
      ${this._scheduleOpen ? this._meals(slots) : nothing}`;
  }

  // ponytail: uses the browser's time zone, which can differ from Home Assistant's
  private _nextMeal(slots: string[]) {
    const now = new Date();
    let next: Date | undefined;
    for (const slot of slots) {
      const time = this._state(`schedule_${slot}_time`)?.state ?? "";
      if (!time.includes(":")) continue;
      const [hour, minute] = time.split(":").map(Number);
      const days: string[] | undefined = this._state(`schedule_${slot}_enabled`)?.attributes.days;
      for (let d = 0; d < 8; d++) {
        const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, hour, minute);
        if (at <= now || (days && !days.includes(WEEKDAYS[(at.getDay() + 6) % 7]))) continue;
        if (!next || at < next) next = at;
        break;
      }
    }
    if (!next) return undefined;
    const time = next.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    return next.toDateString() === now.toDateString()
      ? time
      : `${next.toLocaleDateString([], { weekday: "short" })} ${time}`;
  }

  private _meals(slots: string[]) {
    return html`<div class="meals">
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
      })}
    </div>`;
  }

  private _today() {
    const stats = Object.keys(STAT_LABELS).filter((k) => this._state(k));
    if (!stats.length) return nothing;
    return html`<h3>Today</h3>
      <div class="stats">
        ${stats.map(
          (k) => html`<button class="stat" @click=${() => this._moreInfo(k)}>
            <span class="stat-value">${this.hass.formatEntityState(this._state(k)!)}</span>
            <span class="stat-label">${this._statLabel(k)}</span>
          </button>`,
        )}
      </div>`;
  }

  private _events(max: number) {
    const events: { createTime?: string; eventDesc?: string }[] =
      this._state("today_events")?.attributes.events ?? [];
    return html`<h3>Events</h3>
      ${events.length
        ? events.slice(0, max).map(
            (e) => html`<div class="event">
              <span class="time">${e.createTime?.split(" ").pop()}</span>${e.eventDesc}
            </div>`,
          )
        : html`<div class="event empty">Nothing yet today</div>`}`;
  }

  private _statLabel(key: string) {
    const bowls = this._config.bowls ?? {};
    return STAT_LABELS[key].replace(/^(Left|Right)/, (side) =>
      side === "Left" ? bowls.left || side : bowls.right || side,
    );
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
