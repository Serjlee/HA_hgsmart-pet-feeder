export const SECTIONS = ["feed", "progress", "supplies", "lid", "schedule", "today", "events", "settings"] as const;
export type Section = (typeof SECTIONS)[number];
export const DEFAULT_SECTIONS: Section[] = ["feed", "progress", "supplies", "schedule"];

export const DEFAULT_ICON = "mdi:paw";
// ponytail: assumed desiccant lifetime for its level bar, read it from the device if it varies
export const DESICCANT_DAYS = 30;
export const LOW_FOOD_PERCENT = 20;
export const LOW_DESICCANT_DAYS = 7;
export const CONFIRM_TIMEOUT_MS = 3000;
export const MAX_EVENTS = 5;

// Keys are unique_id suffixes, so renaming entities doesn't break the card
export const STATUS_KEYS = ["online", "lid", "battery_level"];
// The icon alone tells their state, so the text goes into the tooltip
export const ICON_ONLY_KEYS = new Set(["online", "lid"]);
// Today's stats, in display order
export const STAT_KEYS = [
  "today_portions",
  "today_food_dispensed",
  "eating_count",
  "eating_duration",
  "left_eating_count",
  "left_eating_duration",
  "right_eating_count",
  "right_eating_duration",
  "last_meal_duration",
  "last_scheduled_feed",
  "last_manual_feed",
] as const;
// 1_1 and 1_2 match the integration's parse_today_dispensed, the bowl codes come from the
// prototype in issue #23; anything else is a pet eating
export const EVENT_KINDS: Record<string, { icon: string; kind: "feed" | "eat" }> = {
  "1_1": { icon: "mdi:calendar-clock", kind: "feed" },
  "1_2": { icon: "mdi:hand-pointing-down", kind: "feed" },
  "1_9": { icon: "mdi:alpha-l-circle", kind: "eat" },
  "1_10": { icon: "mdi:alpha-r-circle", kind: "eat" },
};
export const EATING_EVENT = { icon: "mdi:silverware-fork-knife", kind: "eat" } as const;
// Rendered by entity domain, so a new setting entity only needs a line here and a label
export const SETTING_KEYS = [
  "meal_call",
  "meal_call_sound",
  "button_lockout",
  "lid_mode",
  "lid_close_speed",
  "lid_close_delay",
  "grams_per_portion",
] as const;
