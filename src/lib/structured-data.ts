import { DAY_KEYS, type BusinessData, type DayKey } from "@/lib/types";
import { usableUrl } from "@/lib/format";

const SCHEMA_DAYS: Record<DayKey, string> = {
  mon: "https://schema.org/Monday",
  tue: "https://schema.org/Tuesday",
  wed: "https://schema.org/Wednesday",
  thu: "https://schema.org/Thursday",
  fri: "https://schema.org/Friday",
  sat: "https://schema.org/Saturday",
  sun: "https://schema.org/Sunday",
};

/**
 * Create conservative Schema.org data from facts already present in a public listing.
 * Missing values stay missing; this helper never invents prices, reviews or coordinates.
 */
export function businessStructuredData(business: BusinessData, town: { name: string; province?: string | null }) {
  const address = business.address;
  const postalAddress = address && (address.street || address.town || address.province || town.name)
    ? {
        "@type": "PostalAddress",
        ...(address.street ? { streetAddress: address.street } : {}),
        addressLocality: address.town || town.name,
        ...(address.province || town.province ? { addressRegion: address.province || town.province } : {}),
      }
    : undefined;

  const openingHoursSpecification = DAY_KEYS.flatMap((day) =>
    (business.hours?.[day] ?? [])
      .filter(([opens, closes]) => /^\d{2}:\d{2}$/.test(opens) && /^\d{2}:\d{2}$/.test(closes))
      .map(([opens, closes]) => ({
        "@type": "OpeningHoursSpecification",
        dayOfWeek: SCHEMA_DAYS[day],
        opensAt: opens,
        closesAt: closes,
      })),
  );

  const sameAs = Object.values(business.social ?? {})
    .map((value) => usableUrl(value))
    .filter((value): value is string => Boolean(value));
  const url = usableUrl(business.website);

  return {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: business.name,
    ...(business.description ? { description: business.description } : {}),
    ...(url ? { url } : {}),
    ...(business.phone ? { telephone: business.phone } : {}),
    ...(postalAddress ? { address: postalAddress } : {}),
    ...(business.area_served ? { areaServed: business.area_served } : {}),
    ...(business.price_level ? { priceRange: business.price_level } : {}),
    ...(typeof business.founded_year === "number" ? { foundingDate: String(business.founded_year) } : {}),
    ...(openingHoursSpecification.length ? { openingHoursSpecification } : {}),
    ...(sameAs.length ? { sameAs: [...new Set(sameAs)] } : {}),
  };
}

/** Escape HTML-significant characters before placing JSON inside a script element. */
export function serializeStructuredData(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");
}
