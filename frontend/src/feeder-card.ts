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

const SECTIONS = ["feed", "progress", "supplies", "lid", "schedule", "today", "events", "settings"] as const;
type Section = (typeof SECTIONS)[number];
const SECTION_LABELS: Record<Section, string> = {
  feed: "Manual feed",
  progress: "Daily progress",
  supplies: "Food and desiccant",
  lid: "Lid (SF35)",
  schedule: "Schedule",
  today: "Today's stats",
  events: "Today's events",
  settings: "Settings",
};
const DEFAULT_SECTIONS: Section[] = ["feed", "progress", "supplies", "schedule"];

interface CardConfig {
  device_id: string;
  title?: string;
  icon?: string;
  sections?: Section[];
  confirm_feed?: boolean;
  bowls?: { left?: string; right?: string };
}

const DEFAULT_ICON = "mdi:paw";
// ponytail: assumed desiccant lifetime for its level bar, read it from the device if it varies
const DESICCANT_DAYS = 30;
const LOW_FOOD_PERCENT = 20;
const LOW_DESICCANT_DAYS = 7;

// Keys are unique_id suffixes, so renaming entities doesn't break the card
const STATUS_KEYS = ["online", "lid", "battery_level"];
// The icon alone tells their state, so the text goes into the tooltip
const ICON_ONLY_KEYS = new Set(["online", "lid"]);
const STAT_LABELS: Record<string, string> = {
  today_portions: "Portions dispensed",
  today_food_dispensed: "Food dispensed",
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
// 1_1 and 1_2 match the integration's parse_today_dispensed, the bowl codes come from the
// prototype in issue #23; anything else is a pet eating
const EVENT_KINDS: Record<string, { icon: string; kind: "feed" | "eat" }> = {
  "1_1": { icon: "mdi:calendar-clock", kind: "feed" },
  "1_2": { icon: "mdi:hand-pointing-down", kind: "feed" },
  "1_9": { icon: "mdi:alpha-l-circle", kind: "eat" },
  "1_10": { icon: "mdi:alpha-r-circle", kind: "eat" },
};
const EATING_EVENT = { icon: "mdi:silverware-fork-knife", kind: "eat" } as const;
const CONFIRM_TIMEOUT_MS = 3000;
// Rendered by entity domain, so a new setting entity only needs a line here
const SETTINGS: [key: string, label: string][] = [
  ["meal_call", "Meal call"],
  ["meal_call_sound", "Meal call sound"],
  ["button_lockout", "Button lockout"],
  ["lid_mode", "Lid mode"],
  ["lid_close_speed", "Lid close speed"],
  ["lid_close_delay", "Lid close delay"],
  ["grams_per_portion", "Grams per portion"],
];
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
        { name: "icon", selector: { icon: { placeholder: DEFAULT_ICON } } },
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
          icon: "Icon",
          sections: "Sections",
          confirm_feed: "Tap Feed twice to feed",
          left: "Left bowl",
          right: "Right bowl",
        })[s.name],
      computeHelper: (s: { name: string }) =>
        s.name === "sections" ? "Shown in this order, drag to rearrange. Left empty, the card shows the default ones" : undefined,
    };
  }

  static getStubConfig(hass: HomeAssistant): CardConfig {
    const entity = Object.values(hass.entities).find((e) => e.platform === "hgsmart" && e.device_id);
    return { device_id: entity?.device_id ?? "", sections: [...DEFAULT_SECTIONS] };
  }

  setConfig(config: CardConfig) {
    if (!config.device_id) throw new Error("Select a feeder");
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

    const sections: Record<Section, () => unknown> = {
      feed: () => this._feed(),
      supplies: () => this._supplies(),
      schedule: () => this._schedule(),
      today: () => this._today(),
      events: () => this._events(),
      progress: () => this._progress(),
      lid: () => this._lid(),
      settings: () => this._settings(),
    };
    return html`<ha-card>
      <div class="header">
        <div class="avatar"><ha-icon icon=${this._config.icon || DEFAULT_ICON}></ha-icon></div>
        <div class="heading">
          <div class="title">${this._config.title || (device.name_by_user ?? device.name)}</div>
          ${this._keys ? this._status() : nothing}
        </div>
      </div>
      ${this._keys
        ? html`<div class="content">
            ${(this._config.sections?.length ? this._config.sections : DEFAULT_SECTIONS).map((s) => sections[s]())}
          </div>`
        : nothing}
    </ha-card>`;
  }

  private _status() {
    const charging = this._state("battery_charging")?.state === "on";
    return html`<div class="status">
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
      ${this._state("low_food")?.state === "on"
        ? html`<button class="chip alert" @click=${() => this._moreInfo("low_food")}>
            <ha-icon icon="mdi:bowl-outline"></ha-icon>
            Low food
          </button>`
        : nothing}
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
    if (!food && !desiccant) return nothing;
    const days = Number(desiccant?.state);
    return html`<div class="supplies">
      ${food
        ? this._tile(
            "set_food_remaining",
            "Food",
            Number(food.state) < LOW_FOOD_PERCENT,
            html`<input
              type="range"
              class="level"
              min="0"
              max="100"
              aria-label="Food level"
              .value=${food.state}
              style="--level: ${Number(food.state)}%"
              @change=${(e: Event) =>
                this._call("number", "set_value", "set_food_remaining", {
                  value: (e.target as HTMLInputElement).value,
                })}
            />`,
          )
        : nothing}
      ${desiccant
        ? this._tile(
            "desiccant_expiry",
            "Desiccant",
            days <= LOW_DESICCANT_DAYS,
            html`<div class="bar" style="--level: ${Math.min(100, (days / DESICCANT_DAYS) * 100)}%"></div>
              <button class="link" @click=${() => this._call("button", "press", "reset_desiccant")}>Reset</button>`,
          )
        : nothing}
    </div>`;
  }

  private _tile(key: string, label: string, low: boolean, body: unknown) {
    const s = this._state(key)!;
    return html`<div class="tile ${low ? "low" : ""}">
      <button class="tile-head" @click=${() => this._moreInfo(key)}>
        <ha-state-icon .hass=${this.hass} .stateObj=${s}></ha-state-icon>
        <span class="tile-label">${label}</span>
        <span class="tile-value">${this.hass.formatEntityState(s)}</span>
      </button>
      <div class="tile-body">${body}</div>
    </div>`;
  }

  private _feed() {
    const portions = this._state("manual_feed_portions");
    if (!portions) return nothing;
    const value = Number(portions.state);
    const { min = 1, max = 9 } = portions.attributes;
    const set = (v: number) => this._call("number", "set_value", "manual_feed_portions", { value: v });
    return html`<div class="feed">
      <div class="stepper" role="group" aria-label="Portions">
        <button aria-label="Fewer portions" ?disabled=${value <= min} @click=${() => set(value - 1)}>
          <ha-icon icon="mdi:minus"></ha-icon>
        </button>
        <button class="count" @click=${() => this._moreInfo("manual_feed_portions")}>
          <span class="count-value">${portions.state}</span>
          ${value === 1 ? "portion" : "portions"}
        </button>
        <button aria-label="More portions" ?disabled=${value >= max} @click=${() => set(value + 1)}>
          <ha-icon icon="mdi:plus"></ha-icon>
        </button>
      </div>
      <button class="feed-button ${this._confirming ? "confirming" : ""}" @click=${this._pressFeed}>
        <ha-icon icon="mdi:food"></ha-icon>
        ${this._confirming ? "Tap to confirm" : "Feed"}
      </button>
    </div>`;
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

  private _slots() {
    return Object.keys(this._keys!)
      .map((k) => /^schedule_(\d+)_time$/.exec(k)?.[1])
      .filter((s): s is string => s !== undefined)
      .sort((a, b) => Number(a) - Number(b));
  }

  private _activeSlots() {
    return this._slots().filter((slot) => this._state(`schedule_${slot}_enabled`)?.state === "on");
  }

  private _schedule() {
    const slots = this._slots();
    if (!slots.length) return nothing;
    const active = this._activeSlots();
    const next = this._nextMeal(active);
    const toggle = () => (this._scheduleOpen = !this._scheduleOpen);
    return html`<div class="row schedule">
        <button class="name" @click=${toggle}>
          <ha-icon icon="mdi:calendar-clock"></ha-icon>
          <span>Schedule <span class="muted">· ${active.length} active</span></span>
        </button>
        ${next ? html`<span class="pill">${next.time} · ${next.when}</span>` : nothing}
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
    if (next.toDateString() !== now.toDateString()) {
      return { time, when: next.toLocaleDateString([], { weekday: "short" }) };
    }
    // ponytail: only refreshes when Home Assistant pushes a state change
    const minutes = Math.ceil((next.getTime() - now.getTime()) / 60000);
    const hours = Math.floor(minutes / 60);
    return { time, when: `in ${hours ? `${hours}h ` : ""}${minutes % 60}m` };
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
            <ha-state-icon .hass=${this.hass} .stateObj=${this._state(k)}></ha-state-icon>
            <span class="stat-text">
              <span class="stat-value">${this.hass.formatEntityState(this._state(k)!)}</span>
              <span class="stat-label">${this._statLabel(k)}</span>
            </span>
          </button>`,
        )}
      </div>`;
  }

  private _events() {
    const events: { createTime?: string; eventDesc?: string; event?: string }[] =
      this._state("today_events")?.attributes.events ?? [];
    return html`<h3>Events</h3>
      ${events.length
        ? html`<ol class="timeline">
            ${events.slice(0, MAX_EVENTS).map((e) => {
              const { icon, kind } = EVENT_KINDS[e.event ?? ""] ?? EATING_EVENT;
              return html`<li class="event">
                <span class="time">${e.createTime?.split(" ").pop()}</span>
                <span class="dot ${kind}"><ha-icon icon=${icon}></ha-icon></span>
                <span>${e.eventDesc}</span>
              </li>`;
            })}
          </ol>`
        : html`<div class="empty">Nothing yet today</div>`}`;
  }

  private _statLabel(key: string) {
    const bowls = this._config.bowls ?? {};
    return STAT_LABELS[key].replace(/^(Left|Right)/, (side) =>
      side === "Left" ? bowls.left || side : bowls.right || side,
    );
  }

  // Today's portions against the meals planned for today, like the prototype in issue #23
  private _progress() {
    const dispensed = this._state("today_portions");
    if (!dispensed) {
      return html`<h3>Daily progress</h3>
        <p class="note">
          Enable the <b>Today's Dispensed Portions</b> sensor to follow today's food.
          <button class="link" @click=${this._openDevice}>Open device</button>
        </p>`;
    }
    const weekday = WEEKDAYS[(new Date().getDay() + 6) % 7];
    const meals = this._activeSlots()
      .map((slot) => ({
        time: this._state(`schedule_${slot}_time`)?.state ?? "",
        portions: Number(this._state(`schedule_${slot}_portions`)?.state) || 0,
        days: this._state(`schedule_${slot}_enabled`)?.attributes.days as string[] | undefined,
      }))
      .filter((m) => m.time.includes(":") && m.portions && (!m.days || m.days.includes(weekday)))
      .sort((a, b) => a.time.localeCompare(b.time));
    const done = Number(dispensed.state) || 0;
    const planned = meals.reduce((sum, m) => sum + m.portions, 0);
    // Fill meals in time order; manual feeds count towards the next unfilled one
    let left = done;
    const fills = meals.map((m) => {
      const filled = Math.min(left, m.portions);
      left -= filled;
      return (filled / m.portions) * 100;
    });
    const grams = this._state("today_food_dispensed");
    const perPortion = Number(this._state("grams_per_portion")?.state);
    const next = this._nextMeal(this._activeSlots());
    return html`<h3>Daily progress</h3>
      <div class="progress">
        <div class="segments" style="grid-template-columns: ${meals.map((m) => `${m.portions}fr`).join(" ") || "1fr"}">
          ${meals.length
            ? meals.map(
                (m, i) => html`<div class="segment" title="${m.time.slice(0, 5)} · ${m.portions} portions">
                  <span style="width: ${fills[i]}%"></span>
                </div>`,
              )
            : html`<div class="segment"><span style="width: ${done ? 100 : 0}%"></span></div>`}
        </div>
        <div class="kpis">
          <button class="kpi" @click=${() => this._moreInfo("today_portions")}>
            <span class="kpi-value">${done}${planned ? html`<small>/${planned}</small>` : nothing}</span>
            <span class="kpi-label">Portions</span>
          </button>
          ${grams && perPortion
            ? html`<button class="kpi" @click=${() => this._moreInfo("today_food_dispensed")}>
                <span class="kpi-value">
                  ${Math.round(Number(grams.state))}${planned
                    ? html`<small>/${Math.round(planned * perPortion)}</small>`
                    : nothing}
                  <small>g</small>
                </span>
                <span class="kpi-label">Grams</span>
              </button>`
            : nothing}
          <button class="kpi" @click=${() => (this._scheduleOpen = true)}>
            <span class="kpi-value">${next?.time ?? "–"}</span>
            <span class="kpi-label">${next ? `Next meal ${next.when}` : "No meals planned"}</span>
          </button>
        </div>
        ${grams && perPortion
          ? nothing
          : html`<p class="note">
              Enable <b>Grams per Portion</b> and <b>Today's Food Dispensed</b> to see grams.
              <button class="link" @click=${this._openDevice}>Open device</button>
            </p>`}
      </div>`;
  }

  // Disabled entities only show on the device page, where they can be enabled
  private _openDevice() {
    history.pushState(null, "", `/config/devices/device/${this._config.device_id}`);
    window.dispatchEvent(new CustomEvent("location-changed"));
  }

  private _lid() {
    if (!this._keys!.open_lid) return nothing;
    const lid = this._state("lid");
    return this._row(
      lid ? "lid" : "open_lid",
      "Lid",
      html`${lid ? html`<span class="value">${this.hass.formatEntityState(lid)}</span>` : nothing}
        <button class="action" @click=${() => this._call("button", "press", "open_lid")}>Open</button>
        <button class="action" @click=${() => this._call("button", "press", "close_lid")}>Close</button>`,
    );
  }

  private _settings() {
    const rows = SETTINGS.filter(([key]) => this._state(key));
    if (!rows.length) return nothing;
    return html`<h3>Settings</h3>
      ${rows.map(([key, label]) => this._row(key, label, this._control(key, this._state(key)!)))}`;
  }

  private _control(key: string, s: HassEntity) {
    switch (s.entity_id.split(".")[0]) {
      case "switch":
        return html`<ha-switch
          .checked=${s.state === "on"}
          @change=${() => this._call("switch", "toggle", key)}
        ></ha-switch>`;
      case "select":
        return html`<select
          @change=${(e: Event) =>
            this._call("select", "select_option", key, { option: (e.target as HTMLSelectElement).value })}
        >
          ${(s.attributes.options ?? []).map(
            (o: string) => html`<option .value=${o} ?selected=${o === s.state}>${o}</option>`,
          )}
        </select>`;
      case "number":
        return html`${this._numberInput(key, s)}
          ${s.attributes.unit_of_measurement
            ? html`<span class="unit">${s.attributes.unit_of_measurement}</span>`
            : nothing}`;
      default:
        return html`<span class="value">${this.hass.formatEntityState(s)}</span>`;
    }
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
