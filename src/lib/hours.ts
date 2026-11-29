import { DAY_KEYS, type BusinessData, type DayKey, type Interval, type OpenStatus } from "./types";

/** Wall-clock parts of `now` in the town's time zone. */
export function zonedParts(now: Date, timeZone: string) {
  const f = new Intl.DateTimeFormat("en-CA", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23", weekday: "short",
  });
  const p: Record<string, string> = {};
  for (const part of f.formatToParts(now)) p[part.type] = part.value;
  const wd = (p["weekday"] ?? "Mon").slice(0, 3).toLowerCase() as DayKey;
  return {
    date: `${p["year"]}-${p["month"]}-${p["day"]}`,
    monthDay: `${p["month"]}-${p["day"]}`,
    day: wd,
    minutes: Number(p["hour"]) * 60 + Number(p["minute"]),
  };
}

const toMin = (t: string) => {
  const [h, m] = t.split(":");
  return Number(h) * 60 + Number(m ?? 0);
};

export function formatTime(t: string) {
  const mins = toMin(t) % (24 * 60);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  const suffix = h >= 12 ? "pm" : "am";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return m === 0 ? `${h12} ${suffix}` : `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function formatIntervals(list: Interval[] | undefined | null) {
  if (!list) return "Not listed";
  if (list.length === 0) return "Closed";
  return list.map(([a, b]) => `${formatTime(a)} – ${formatTime(b)}`).join(", ");
}

function prevDay(d: DayKey): DayKey {
  const i = DAY_KEYS.indexOf(d);
  return DAY_KEYS[(i + 6) % 7] ?? "sun";
}

function shiftDate(date: string, days: number) {
  const dt = new Date(`${date}T12:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

/** True when MM-DD falls inside a seasonal window, which may wrap the new year. */
export function inSeason(monthDay: string, from: string, to: string) {
  return from <= to ? monthDay >= from && monthDay <= to : monthDay >= from || monthDay <= to;
}

/** Intervals that apply on a given calendar date, honouring holiday exceptions. undefined = unknown. */
function intervalsFor(b: BusinessData, date: string, day: DayKey): { list: Interval[] | undefined; note?: string } {
  const ex = b.hours_exceptions?.find((e) => e.date === date);
  if (ex) {
    const note = ex.note ?? undefined;
    if (ex.closed) return note ? { list: [], note } : { list: [] };
    return note ? { list: ex.hours ?? [], note } : { list: ex.hours ?? [] };
  }
  if (!b.hours) return { list: undefined };
  return { list: b.hours[day] };
}

/**
 * Whether a business is open at `now`, computed from real time in the town's zone.
 * Never guesses: missing hours give "unknown".
 */
export function getOpenStatus(b: BusinessData, now: Date, timeZone: string): OpenStatus {
  if (b.status === "closed" || b.status === "closed_permanently") return { state: "closed_permanently", label: "Permanently closed" };
  const z = zonedParts(now, timeZone);
  if (b.seasonal && !inSeason(z.monthDay, b.seasonal.open_from, b.seasonal.open_to)) {
    return { state: "out_of_season", label: "Closed for the season", detail: `Open ${seasonLabel(b.seasonal.open_from)} to ${seasonLabel(b.seasonal.open_to)}` };
  }
  const today = intervalsFor(b, z.date, z.day);
  const yesterday = intervalsFor(b, shiftDate(z.date, -1), prevDay(z.day));
  if (today.list === undefined && yesterday.list === undefined) {
    return b.hours_note ? { state: "unknown", label: "Hours not listed", detail: b.hours_note } : { state: "unknown", label: "Hours unknown" };
  }
  // Overnight intervals from yesterday that run past midnight.
  for (const [a, e] of yesterday.list ?? []) {
    const s = toMin(a), end = toMin(e);
    if (end <= s && z.minutes < end) return openUntil(e, end - z.minutes, today.note);
  }
  for (const [a, e] of today.list ?? []) {
    const s = toMin(a);
    let end = toMin(e);
    if (end <= s) end += 24 * 60;
    if (z.minutes >= s && z.minutes < end) return openUntil(e, end - z.minutes, today.note);
  }
  if (today.list === undefined) return { state: "unknown", label: "Today's hours unknown" };
  const next = (today.list ?? []).map(([a]) => a).find((a) => toMin(a) > z.minutes);
  const detail = next ? `Opens ${formatTime(next)}` : today.note ?? "Closed for the rest of today";
  return { state: "closed", label: today.list.length === 0 && today.note ? `Closed · ${today.note}` : "Closed now", detail };
}

function openUntil(end: string, left: number, note?: string): OpenStatus {
  const detail = `Until ${formatTime(end)}${note ? ` · ${note}` : ""}`;
  return left <= 45 ? { state: "closing_soon", label: "Closing soon", detail } : { state: "open", label: "Open now", detail };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export function seasonLabel(md: string) {
  const [m, d] = md.split("-");
  return `${MONTHS[Number(m) - 1] ?? m} ${Number(d)}`;
}

/** Upcoming exceptions within the next `days` days, for showing holiday hours. */
export function upcomingExceptions(b: BusinessData, now: Date, timeZone: string, days = 45) {
  const today = zonedParts(now, timeZone).date;
  const last = shiftDate(today, days);
  return (b.hours_exceptions ?? []).filter((e) => e.date >= today && e.date <= last).sort((a, c) => a.date.localeCompare(c.date));
}
