import { z } from "zod";
import { usableUrl } from "./format";
import { DAY_KEYS, DAY_LABELS, type BusinessData, type OpenStatus } from "./types";
import { formatIntervals } from "./hours";

export const businessQuestionInput = z.object({
  id: z.string().trim().min(1).max(100),
  question: z.string().trim().min(1).max(1000),
});

export type BusinessFact = { field: string; label: string; value: unknown };
export type AnswerSource = { field: string; label: string; source: string; asOf: string | null };

// Explicit public-information projection: never send role IDs or arbitrary JSON to AI.
export function businessFacts(b: BusinessData, open: OpenStatus, checkedAt: string, timezone: string): BusinessFact[] {
  const facts: BusinessFact[] = [
    { field: "name", label: "Business name", value: b.name },
    { field: "status", label: "Business status", value: b.status },
    { field: "open_now", label: "Current opening status", value: { ...open, checkedAt, timezone } },
    { field: "description", label: "Description", value: b.description },
    { field: "subcategory", label: "Business type", value: b.subcategory },
    { field: "address", label: "Address", value: b.address },
    { field: "phone", label: "Phone", value: b.phone },
    { field: "website", label: "Website", value: usableUrl(b.website) },
    { field: "booking_url", label: "Booking", value: usableUrl(b.booking_url) },
    { field: "hours", label: "Weekly hours", value: b.hours ? DAY_KEYS.map(day => `${DAY_LABELS[day]}: ${formatIntervals(b.hours?.[day])}`) : null },
    { field: "hours_note", label: "Hours note", value: b.hours_note },
    { field: "hours_exceptions", label: "Holiday hours", value: b.hours_exceptions },
    { field: "seasonal", label: "Season", value: b.seasonal },
    { field: "price_level", label: "Price level", value: b.price_level },
    { field: "payment", label: "Payment methods", value: b.payment },
    { field: "languages", label: "Languages", value: b.languages },
    { field: "tags", label: "Services and tags", value: b.tags },
    { field: "attributes", label: "Amenities", value: b.attributes },
    { field: "owner_content", label: "Owner's note", value: b.owner_content?.text },
    { field: "deals", label: "Listed deals", value: b.deals },
    { field: "data_note", label: "Listing caveat", value: b.data_note },
    { field: "founded_year", label: "Founded", value: b.founded_year },
    { field: "area_served", label: "Service area", value: b.area_served },
    { field: "credentials", label: "Listed credentials", value: b.credentials },
    { field: "history", label: "History", value: b.history },
  ];
  return facts.filter(f => f.value != null && f.value !== "" && (!Array.isArray(f.value) || f.value.length > 0));
}

export function answerSources(b: BusinessData, facts: BusinessFact[], fields: string[]): AnswerSource[] {
  return [...new Set(fields)].flatMap(field => {
    const fact = facts.find(f => f.field === field);
    if (!fact) return [];
    const source = [...(b.sources ?? [])].filter(s => s.fields.includes(field === "open_now" ? "hours" : field)).sort((a, c) => c.as_of.localeCompare(a.as_of))[0];
    return [{ field, label: fact.label, source: source?.source ?? "Business listing", asOf: source?.as_of ?? b.last_updated ?? null }];
  });
}

export const businessAnswerSchema = z.object({
  answer: z.string().trim().min(1).max(6000),
  fields: z.array(z.string()).max(25),
});