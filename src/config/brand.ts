/**
 * Product brand. LOCALLY is a provisional working name: change it here (and the
 * logo in src/components/site/BrandMark.tsx) and every page, title and share card follows.
 */
export const BRAND = {
  name: "LOCALLY",
  slogan: "Discover local, wherever you go.",
  shortDescription:
    "A town's own front door to the internet: local businesses, events, news and neighbours in one trustworthy place.",
  twitter: undefined as string | undefined,
} as const;

/**
 * Which town this deployment serves. Its name, summary and settings live in the
 * town_settings table, so another town only swaps its data and this id.
 */
export const TOWN = {
  id: "fergie",
  fallbackName: "Fergie",
  timezone: "America/Toronto",
} as const;

export function pageTitle(part?: string) {
  return part ? `${part} · ${BRAND.name}` : `${BRAND.name} · ${BRAND.slogan}`;
}
