import { localize } from "./localize";

export interface Meal {
  time: string; // "HH:MM:SS", local
  portions: number;
  days?: string[]; // weekly schedules (SF35) only
}

const WEEKDAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const weekday = (date: Date) => WEEKDAYS[(date.getDay() + 6) % 7];

export const runsOn = (meal: Meal, date: Date) => !meal.days || meal.days.includes(weekday(date));

export const mealsOn = (meals: Meal[], date: Date) =>
  meals
    .filter((m) => m.time.includes(":") && m.portions && runsOn(m, date))
    .sort((a, b) => a.time.localeCompare(b.time));

// Percent filled per meal, in time order; manual feeds count towards the next unfilled one
export const fillMeals = (meals: Meal[], dispensed: number) => {
  let left = dispensed;
  return meals.map((m) => {
    const filled = Math.min(left, m.portions);
    left -= filled;
    return (filled / m.portions) * 100;
  });
};

// ponytail: uses the browser's time zone, which can differ from Home Assistant's
export const nextMeal = (meals: Meal[], language: string, now = new Date()) => {
  let next: Date | undefined;
  for (const meal of meals) {
    if (!meal.time.includes(":")) continue;
    const [hour, minute] = meal.time.split(":").map(Number);
    for (let d = 0; d < 8; d++) {
      const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, hour, minute);
      if (at <= now || !runsOn(meal, at)) continue;
      if (!next || at < next) next = at;
      break;
    }
  }
  if (!next) return undefined;
  const time = next.toLocaleTimeString(language, { hour: "2-digit", minute: "2-digit" });
  if (next.toDateString() !== now.toDateString()) {
    return { time, when: next.toLocaleDateString(language, { weekday: "short" }) };
  }
  // ponytail: only refreshes when Home Assistant pushes a state change
  const minutes = Math.ceil((next.getTime() - now.getTime()) / 60000);
  const hours = Math.floor(minutes / 60);
  return { time, when: localize(language, "in_time", { time: `${hours ? `${hours}h ` : ""}${minutes % 60}m` }) };
};

// 2024-01-01 was a Monday
export const dayName = (day: string, language: string) =>
  new Date(2024, 0, 1 + WEEKDAYS.indexOf(day)).toLocaleDateString(language, { weekday: "short" });

// Just the time today, then yesterday, the weekday within a week, the date before that
export const compactDateTime = (date: Date, language: string, now = new Date()) => {
  const time = date.toLocaleTimeString(language, { hour: "2-digit", minute: "2-digit" });
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOfDay(now) - startOfDay(date)) / 86400000);
  if (days === 0) return time;
  if (days === 1) {
    const yesterday = new Intl.RelativeTimeFormat(language, { numeric: "auto" }).format(-1, "day");
    return `${yesterday} ${time}`;
  }
  const day =
    days > 1 && days < 7
      ? date.toLocaleDateString(language, { weekday: "short" })
      : date.toLocaleDateString(language, { day: "numeric", month: "short" });
  return `${day} ${time}`;
};
