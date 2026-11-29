import type { Interval } from "./types";

const RANGE = /^([01]?\d|2[0-3]):([0-5]\d)\s*[-–]\s*([01]?\d|2[0-4]):([0-5]\d)$/;

/** "09:00-17:00, 18:00-22:00" → intervals; "closed" → []; "" → null (unknown). */
export function parseHoursInput(text: string): Interval[] | null | "invalid" {
  const t = text.trim().toLowerCase();
  if (t === "") return null;
  if (t === "closed") return [];
  const out: Interval[] = [];
  for (const part of t.split(",")) {
    const m = RANGE.exec(part.trim());
    if (!m) return "invalid";
    const pad = (h: string) => h.padStart(2, "0");
    out.push([`${pad(m[1]!)}:${m[2]}`, `${pad(m[3]!)}:${m[4]}`]);
  }
  return out;
}

export function formatHoursInput(list: Interval[] | undefined | null) {
  if (list === undefined || list === null) return "";
  if (list.length === 0) return "closed";
  return list.map(([a, b]) => `${a}-${b}`).join(", ");
}
