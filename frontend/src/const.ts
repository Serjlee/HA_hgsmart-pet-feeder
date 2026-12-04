export const SECTIONS = ["feed", "progress", "supplies", "lid", "schedule", "today", "events", "settings"] as const;
export type Section = (typeof SECTIONS)[number];
export const SECTION_LABELS: Record<Section, string> = {
  feed: "Manual feed",
  progress: "Daily progress",
  supplies: "Food and desiccant",
  lid: "Lid (SF35)",
  schedule: "Schedule",
  today: "Today's stats",
  events: "Today's events",
  settings: "Settings",
};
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
export const STAT_LABELS: Record<string, string> = {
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
// 1_1 and 1_2 match the integration's parse_today_dispensed, the bowl codes come from the
// prototype in issue #23; anything else is a pet eating
export const EVENT_KINDS: Record<string, { icon: string; kind: "feed" | "eat" }> = {
  "1_1": { icon: "mdi:calendar-clock", kind: "feed" },
  "1_2": { icon: "mdi:hand-pointing-down", kind: "feed" },
  "1_9": { icon: "mdi:alpha-l-circle", kind: "eat" },
  "1_10": { icon: "mdi:alpha-r-circle", kind: "eat" },
};
export const EATING_EVENT = { icon: "mdi:silverware-fork-knife", kind: "eat" } as const;
// Rendered by entity domain, so a new setting entity only needs a line here
export const SETTINGS: [key: string, label: string][] = [
  ["meal_call", "Meal call"],
  ["meal_call_sound", "Meal call sound"],
  ["button_lockout", "Button lockout"],
  ["lid_mode", "Lid mode"],
  ["lid_close_speed", "Lid close speed"],
  ["lid_close_delay", "Lid close delay"],
  ["grams_per_portion", "Grams per portion"],
];
