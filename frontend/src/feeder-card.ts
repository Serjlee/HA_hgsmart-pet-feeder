import { LitElement, html, nothing, unsafeCSS } from "lit";
import {
  CONFIRM_TIMEOUT_MS,
  DEFAULT_ICON,
  DEFAULT_SECTIONS,
  DESICCANT_DAYS,
  EATING_EVENT,
  EVENT_KINDS,
  ICON_ONLY_KEYS,
  LOW_DESICCANT_DAYS,
  LOW_FOOD_PERCENT,
  MAX_EVENTS,
  SECTIONS,
  SETTING_KEYS,
  STAT_KEYS,
  STATUS_KEYS,
  type Section,
} from "./const";
import { configForm, stubConfig } from "./editor";
import styles from "./feeder-card.css";
import { localize, type Key } from "./localize";
import { compactDateTime, dayName, fillMeals, formatNextFeed, mealsOn, type Meal } from "./meals";
import type { CardConfig, HassEntity, HomeAssistant } from "./types";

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

  static getConfigForm = configForm;
  static getStubConfig = stubConfig;

  setConfig(config: CardConfig) {
    if (!config.device_id) throw new Error(localize(undefined, "select_feeder"));
    const unknown = config.sections?.filter((s) => !SECTIONS.includes(s));
    if (unknown?.length) {
      throw new Error(
        localize(undefined, "unknown_sections", { sections: unknown.join(", "), valid: SECTIONS.join(", ") }),
      );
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
    // Either entity can identify the feeder if the other has been disabled.
    const anchors = [["sensor", "next_scheduled_feed"], ["button", "feed"]] as const;
    let prefix: string | undefined;
    for (const [domain, key] of anchors) {
      const match = Object.entries(entries).find(
        ([id, entry]) => id.startsWith(`${domain}.`) && entry?.unique_id.endsWith(`_${key}`),
      )?.[1];
      if (match) {
        prefix = match.unique_id.slice(0, -key.length);
        break;
      }
    }
    if (!prefix) return;
    const keys: Record<string, string> = {};
    for (const [entityId, entry] of Object.entries(entries)) {
      if (entry?.unique_id.startsWith(prefix)) keys[entry.unique_id.slice(prefix.length)] = entityId;
    }
    if (this._resolvedFor === deviceId) this._keys = keys;
  }

  private _t(key: Key, vars?: Record<string, string | number>) {
    return localize(this.hass.language, key, vars);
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
    if (!device) return html`<ha-card><div class="content">${this._t("not_found")}</div></ha-card>`;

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
            ${this._t("low_food")}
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
            this._t("food"),
            Number(food.state) < LOW_FOOD_PERCENT,
            html`<input
              type="range"
              class="level"
              min="0"
              max="100"
              aria-label=${this._t("food_level")}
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
            this._t("desiccant"),
            days <= LOW_DESICCANT_DAYS,
            html`<div class="bar" style="--level: ${Math.min(100, (days / DESICCANT_DAYS) * 100)}%"></div>
              <button class="link" @click=${() => this._call("button", "press", "reset_desiccant")}>${this._t("reset")}</button>`,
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
    if (!portions || !this._state("feed")) return nothing;
    const value = Number(portions.state);
    const { min = 1, max = 9 } = portions.attributes;
    const set = (v: number) => this._call("number", "set_value", "manual_feed_portions", { value: v });
    return html`<div class="feed">
      <div class="stepper" role="group" aria-label=${this._t("portions_group")}>
        <button aria-label=${this._t("fewer_portions")} ?disabled=${value <= min} @click=${() => set(value - 1)}>
          <ha-icon icon="mdi:minus"></ha-icon>
        </button>
        <button class="count" @click=${() => this._moreInfo("manual_feed_portions")}>
          <span class="count-value">${portions.state}</span>
          ${this._t(value === 1 ? "portion" : "portions")}
        </button>
        <button aria-label=${this._t("more_portions")} ?disabled=${value >= max} @click=${() => set(value + 1)}>
          <ha-icon icon="mdi:plus"></ha-icon>
        </button>
      </div>
      <button class="feed-button ${this._confirming ? "confirming" : ""}" @click=${this._pressFeed}>
        <ha-icon icon="mdi:food"></ha-icon>
        ${this._t(this._confirming ? "tap_to_confirm" : "feed")}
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

  private _activeMeals(): Meal[] {
    return this._slots()
      .filter((slot) => this._state(`schedule_${slot}_enabled`)?.state === "on")
      .map((slot) => ({
        time: this._state(`schedule_${slot}_time`)?.state ?? "",
        portions: Number(this._state(`schedule_${slot}_portions`)?.state) || 0,
        days: this._state(`schedule_${slot}_enabled`)?.attributes.days,
      }));
  }

  private _schedule() {
    const slots = this._slots();
    if (!slots.length) return nothing;
    const active = this._activeMeals();
    const next = this._nextFeed();
    const toggle = () => (this._scheduleOpen = !this._scheduleOpen);
    return html`<div class="row schedule">
        <button class="name" @click=${toggle}>
          <ha-icon icon="mdi:calendar-clock"></ha-icon>
          <span>${this._t("schedule")} <span class="muted">· ${this._t("active", { count: active.length })}</span></span>
        </button>
        ${next ? html`<span class="pill">${next.time} · ${next.when}</span>` : nothing}
        <button class="action" aria-expanded=${String(!!this._scheduleOpen)} @click=${toggle}>
          ${this._t(this._scheduleOpen ? "done" : "edit")}
        </button>
      </div>
      ${this._scheduleOpen ? this._meals(slots) : nothing}`;
  }

  private _nextFeed(sensor = this._state("next_scheduled_feed")) {
    return sensor ? formatNextFeed(sensor.state, this.hass.language, this.hass.config.time_zone) : undefined;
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
          <span class="days">${days?.map((d) => dayName(d, this.hass.language)).join(" ")}</span>
          ${portions ? this._numberInput(`schedule_${slot}_portions`, portions) : nothing}
        </div>`;
      })}
    </div>`;
  }

  private _today() {
    const stats = STAT_KEYS.filter((k) => this._state(k));
    if (!stats.length) return nothing;
    return html`<h3>${this._t("today")}</h3>
      <div class="stats">
        ${stats.map(
          (k) => html`<button class="stat" @click=${() => this._moreInfo(k)}>
            <ha-state-icon .hass=${this.hass} .stateObj=${this._state(k)}></ha-state-icon>
            <span class="stat-text">
              <span class="stat-value">${this._statValue(this._state(k)!)}</span>
              <span class="stat-label">${this._statLabel(k)}</span>
            </span>
          </button>`,
        )}
      </div>`;
  }

  private _events() {
    const events: { createTime?: string; eventDesc?: string; event?: string }[] =
      this._state("today_events")?.attributes.events ?? [];
    return html`<h3>${this._t("events")}</h3>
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
        : html`<div class="empty">${this._t("nothing_yet")}</div>`}`;
  }

  private _statLabel(key: (typeof STAT_KEYS)[number]) {
    const side = key.startsWith("left_") ? "left" : key.startsWith("right_") ? "right" : undefined;
    const bowl = side ? this._config.bowls?.[side] || this._t(side) : "";
    return this._t(`stat.${key}`, { bowl });
  }

  // Timestamps written out in full wrap, so they're kept to what tells them apart
  private _statValue(s: HassEntity) {
    const date = new Date(s.state);
    if (s.attributes.device_class !== "timestamp" || isNaN(date.getTime())) {
      return this.hass.formatEntityState(s);
    }
    return compactDateTime(date, this.hass.language);
  }

  // Today's portions against the meals planned for today, like the prototype in issue #23
  private _progress() {
    const dispensed = this._state("today_portions");
    if (!dispensed) {
      const [before, after] = this._t("enable_sensor").split("{sensor}");
      return html`<h3>${this._t("daily_progress")}</h3>
        <p class="note">
          ${before}<b>Today's Dispensed Portions</b>${after}
          <button class="link" @click=${this._openDevice}>${this._t("open_device")}</button>
        </p>`;
    }
    const active = this._activeMeals();
    const meals = mealsOn(active, new Date());
    const done = Number(dispensed.state) || 0;
    const planned = meals.reduce((sum, m) => sum + m.portions, 0);
    const fills = fillMeals(meals, done);
    const grams = this._state("today_food_dispensed");
    const perPortion = Number(this._state("grams_per_portion")?.state);
    const nextSensor = this._state("next_scheduled_feed");
    const next = this._nextFeed(nextSensor);
    return html`<h3>${this._t("daily_progress")}</h3>
      <div class="progress">
        <div class="segments" style="grid-template-columns: ${meals.map((m) => `${m.portions}fr`).join(" ") || "1fr"}">
          ${meals.length
            ? meals.map(
                (m, i) => html`<div class="segment" title="${m.time.slice(0, 5)} · ${m.portions} ${this._t(m.portions === 1 ? "portion" : "portions")}">
                  <span style="width: ${fills[i]}%"></span>
                </div>`,
              )
            : html`<div class="segment"><span style="width: ${done ? 100 : 0}%"></span></div>`}
        </div>
        <div class="kpis">
          <button class="kpi" @click=${() => this._moreInfo("today_portions")}>
            <span class="kpi-value">${done}${planned ? html`<small>/${planned}</small>` : nothing}</span>
            <span class="kpi-label">${this._t("kpi_portions")}</span>
          </button>
          ${grams && perPortion
            ? html`<button class="kpi" @click=${() => this._moreInfo("today_food_dispensed")}>
                <span class="kpi-value">
                  ${Math.round(Number(grams.state))}${planned
                    ? html`<small>/${Math.round(planned * perPortion)}</small>`
                    : nothing}
                  <small>g</small>
                </span>
                <span class="kpi-label">${this._t("kpi_grams")}</span>
              </button>`
            : nothing}
          ${nextSensor
            ? html`<button class="kpi" @click=${() => (this._scheduleOpen = true)}>
                <span class="kpi-value">${next?.time ?? "–"}</span>
                <span class="kpi-label">${next
                  ? this._t("next_meal", { when: next.when })
                  : nextSensor.state === "unknown"
                    ? this._t("no_meals")
                    : this.hass.formatEntityState(nextSensor)}</span>
              </button>`
            : nothing}
        </div>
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
      this._t("lid"),
      html`${lid ? html`<span class="value">${this.hass.formatEntityState(lid)}</span>` : nothing}
        <button class="action" @click=${() => this._call("button", "press", "open_lid")}>${this._t("open")}</button>
        <button class="action" @click=${() => this._call("button", "press", "close_lid")}>${this._t("close")}</button>`,
    );
  }

  private _settings() {
    const rows = SETTING_KEYS.filter((key) => this._state(key));
    if (!rows.length) return nothing;
    return html`<h3>${this._t("settings")}</h3>
      ${rows.map((key) => this._row(key, this._t(`setting.${key}`), this._control(key, this._state(key)!)))}`;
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
  description: localize(undefined, "card_description"),
  preview: true,
});
