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

export const formatNextFeed = (state: string, language: string, timeZone: string, now = new Date()) => {
  const next = new Date(state);
  if (!Number.isFinite(next.getTime())) return undefined;

  const time = next.toLocaleTimeString(language, { hour: "2-digit", minute: "2-digit", timeZone });
  const localDate = new Intl.DateTimeFormat(language, { timeZone });
  if (localDate.format(next) !== localDate.format(now)) {
    return { time, when: next.toLocaleDateString(language, { weekday: "short", timeZone }) };
  }
  const minutes = Math.max(0, Math.ceil((next.getTime() - now.getTime()) / 60000));
  const hours = Math.floor(minutes / 60);
  const formatUnit = (value: number, unit: "hour" | "minute") =>
    new Intl.NumberFormat(language, { style: "unit", unit, unitDisplay: "narrow" }).format(value);
  const remainder = formatUnit(minutes % 60, "minute");
  const duration = hours ? `${formatUnit(hours, "hour")} ${remainder}` : remainder;
  return { time, when: localize(language, "in_time", { time: duration }) };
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
