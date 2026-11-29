import { TOWN } from "@/config/brand";

export function formatDate(iso: string | null | undefined, opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric" }) {
  if (!iso) return "";
  const d = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(`${iso}T12:00:00Z`) : new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("en-CA", { timeZone: TOWN.timezone, ...opts }).format(d);
}

export function formatDateTime(iso: string | null | undefined) {
  return formatDate(iso, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export const POST_KINDS: Record<string, string> = {
  general: "General",
  lost_found: "Lost & found",
  event: "Event",
  looking_for: "Looking for",
  help_offered: "Help offered",
  road_closure: "Road closure",
};

/** Days since a YYYY-MM-DD date, for freshness labels. */
export function daysSince(date: string | null | undefined, now = new Date()) {
  if (!date) return null;
  return Math.floor((now.getTime() - new Date(`${date}T12:00:00Z`).getTime()) / 86400000);
}

export function freshnessLabel(date: string | null | undefined) {
  const d = daysSince(date);
  if (d === null) return { label: "Date unknown", stale: true };
  if (d <= 0) return { label: "Updated today", stale: false };
  if (d < 60) return { label: `Updated ${d} day${d === 1 ? "" : "s"} ago`, stale: false };
  if (d < 365) return { label: `Updated ${Math.round(d / 30)} months ago`, stale: d > 180 };
  return { label: `Updated over a year ago`, stale: true };
}

/**
 * A link is usable only when it is a real http(s) address. The seed data uses
 * placeholder domains (.example, .test, .invalid, localhost) that lead nowhere.
 */
export function usableUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url.trim());
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    const host = u.hostname.toLowerCase();
    if (host === "localhost" || /\.(example|test|invalid|localhost)$/.test(host) || host === "example.com" || host.endsWith(".example.com")) return null;
    return u.toString();
  } catch {
    return null;
  }
}
