import { createFileRoute, Link, notFound, type ErrorComponentProps } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Globe, Phone, CalendarCheck, MapPinned, Info, ArrowLeft, Share2 } from "lucide-react";
import { toast } from "sonner";
import { pageTitle } from "@/config/brand";
import { getBusiness } from "@/lib/town.functions";
import { OpenBadge } from "@/components/site/OpenBadge";
import { ImageGallery } from "@/components/media/ImageUploader";
import { BusinessActions } from "@/components/business/BusinessActions";
import { BusinessQuestions } from "@/components/business/BusinessQuestions";
import { ListingOwnership } from "@/components/business/ListingOwnership";
import { DAY_KEYS, DAY_LABELS, type BusinessData, type SourceEntry } from "@/lib/types";
import { formatIntervals, seasonLabel, upcomingExceptions, zonedParts } from "@/lib/hours";
import { formatDate, freshnessLabel, usableUrl } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { businessStructuredData, serializeStructuredData } from "@/lib/structured-data";

const bizQuery = (id: string) =>
  queryOptions({
    queryKey: ["business", id],
    queryFn: async () => {
      const r = await getBusiness({ data: { id } });
      if (!r) throw notFound();
      return r;
    },
  });

export const Route = createFileRoute("/business/$id")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(bizQuery(params.id)),
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: pageTitle("Business") }, { name: "robots", content: "noindex" }] };
    const b = loaderData.business;
    const desc = `${b.subcategory ?? loaderData.categoryName} in ${loaderData.town.name}. ${b.description ?? ""}`.trim();
    return {
      meta: [
        { title: pageTitle(`${b.name}, ${loaderData.town.name}`) },
        { name: "description", content: desc },
        { property: "og:title", content: `${b.name} · ${loaderData.town.name}` },
        { property: "og:description", content: desc },
        { property: "og:type", content: "business.business" },
        { name: "twitter:card", content: "summary" },
      ],
      scripts: [
        { type: "application/ld+json", children: serializeStructuredData(businessStructuredData(b, loaderData.town)) },
      ],
    };
  },
  component: BusinessPage,
  errorComponent: ({ error }: ErrorComponentProps) => <div className="mx-auto max-w-3xl px-4 py-20 text-center"><h1 className="text-2xl font-semibold">This page didn't load</h1><p className="mt-2 text-muted-foreground">{error instanceof Error ? error.message : "Please try again."}</p></div>,
  notFoundComponent: () => <div className="mx-auto max-w-3xl px-4 py-20 text-center"><h1 className="text-2xl font-semibold">Business not found</h1><Link to="/directory" className="mt-4 inline-block font-semibold text-primary">Back to the directory</Link></div>,
});

function sourceFor(sources: SourceEntry[] | null | undefined, field: string) {
  return [...(sources ?? [])].filter((s) => s.fields.includes(field)).sort((a, b) => b.as_of.localeCompare(a.as_of))[0];
}

function SourceLine({ b, field }: { b: BusinessData; field: string }) {
  const s = sourceFor(b.sources, field);
  if (!s) return <p className="mt-1 text-xs text-muted-foreground">Source not recorded</p>;
  const f = freshnessLabel(s.as_of);
  return <p className={cn("mt-1 text-xs", f.stale ? "text-warning" : "text-muted-foreground")}>Source: {s.source} · as of {formatDate(s.as_of)}{f.stale ? " · may be out of date" : ""}</p>;
}

const ATTR_LABELS: Record<string, string> = {
  wheelchair: "Wheelchair access", parking: "Parking", indoor_seating: "Indoor seating", outdoor_seating: "Outdoor seating",
  takeaway: "Takeaway", delivery: "Delivery", reservation: "Reservations", dog: "Dogs", air_conditioning: "Air conditioning",
};

function BusinessPage() {
  const { id } = Route.useParams();
  const { data } = useSuspenseQuery(bizQuery(id));
  const b = data.business;
  const website = usableUrl(b.website);
  const now = new Date(data.checkedAt);
  const today = zonedParts(now, data.town.timezone).day;
  const exceptions = upcomingExceptions(b, now, data.town.timezone);
  const attrs = Object.entries(b.attributes ?? {}).filter(([k, v]) => k in ATTR_LABELS && v !== null && v !== undefined);
  const fresh = freshnessLabel(b.last_updated);
  const share = async () => {
    const url = window.location.href;
    if (navigator.share) { try { await navigator.share({ title: b.name, url }); } catch { /* cancelled */ } }
    else { await navigator.clipboard.writeText(url); toast.success("Link copied"); }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Link to="/directory" className="no-print inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Directory</Link>
      <header className="mt-5 grid gap-6 border-b border-border pb-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-ink">{b.subcategory ?? data.categoryName}{data.neighbourhoodName ? ` · ${data.neighbourhoodName}` : ""}</p>
          <h1 className="mt-2 flex flex-wrap items-center gap-3 text-4xl font-semibold sm:text-5xl">
            {b.name}
          </h1>
          {b.description ? <p className="mt-4 max-w-2xl text-lg text-muted-foreground">{b.description}</p> : null}
          <SourceLine b={b} field="description" />
          {b.images?.length ? <div className="mt-5 max-w-2xl"><ImageGallery paths={b.images} alt={b.name} /></div> : null}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <OpenBadge status={data.open} />
            {data.open.detail ? <span className="text-sm text-muted-foreground">{data.open.detail}</span> : null}
          </div>
        </div>
        <div className="no-print flex flex-wrap gap-2">
          {b.phone ? <Button asChild><a href={`tel:${b.phone}`}><Phone /> Call</a></Button> : null}
          {website ? <Button asChild variant="outline"><a href={website} target="_blank" rel="noopener noreferrer"><Globe /> Visit website</a></Button> : <Button variant="outline" disabled title="Currently no website available"><Globe /> No website available</Button>}
          {usableUrl(b.booking_url) ? <Button asChild variant="outline"><a href={usableUrl(b.booking_url) ?? undefined} target="_blank" rel="noopener noreferrer"><CalendarCheck /> Book</a></Button> : null}
          <Button variant="ghost" onClick={share}><Share2 /> Share</Button>
        </div>
      </header>

      {b.status === "closed" ? <p className="mt-6 rounded-xl bg-destructive/10 p-4 text-sm font-medium text-destructive">This business is listed as permanently closed.</p> : null}
      {b.data_note ? <p className="mt-6 flex gap-2 rounded-xl bg-warning-soft p-4 text-sm"><Info className="size-4 shrink-0 text-warning" /> {b.data_note}</p> : null}

      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-10">
          <section aria-labelledby="hours">
            <h2 id="hours" className="text-2xl font-semibold">Hours</h2>
            {b.seasonal ? <p className="mt-2 text-sm">Seasonal: open {seasonLabel(b.seasonal.open_from)} to {seasonLabel(b.seasonal.open_to)}.</p> : null}
            {b.hours ? (
              <table className="mt-4 w-full max-w-md text-sm">
                <tbody>
                  {DAY_KEYS.map((d) => (
                    <tr key={d} className={cn("border-b border-border/60", d === today && "font-semibold")}>
                      <th scope="row" className="py-2 pr-4 text-left font-medium">{DAY_LABELS[d]}{d === today ? <span className="ml-2 text-xs text-accent-ink">Today</span> : null}</th>
                      <td className="py-2">{formatIntervals(b.hours?.[d])}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : <p className="mt-3 rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">Hours aren't listed. {b.hours_note ?? "Call ahead to check."}</p>}
            {b.hours && b.hours_note ? <p className="mt-3 text-sm text-muted-foreground">{b.hours_note}</p> : null}
            {exceptions.length ? (
              <div className="mt-4 rounded-xl bg-secondary p-4 text-sm">
                <p className="font-semibold">Holiday hours</p>
                <ul className="mt-1 space-y-1">{exceptions.map((e) => <li key={e.date}>{formatDate(e.date, { weekday: "short", month: "short", day: "numeric" })}: {e.closed ? "Closed" : formatIntervals(e.hours)}{e.note ? ` (${e.note})` : ""}</li>)}</ul>
              </div>
            ) : null}
            <SourceLine b={b} field="hours" />
          </section>

          {b.owner_content?.text ? (
            <section aria-labelledby="owner-note" className="rounded-2xl bg-accent-soft p-6">
              <h2 id="owner-note" className="text-xl font-semibold">From the owner</h2>
              <p className="mt-2 whitespace-pre-line">{b.owner_content.text}</p>
              {b.owner_content.edited ? <p className="mt-2 text-xs text-muted-foreground">Written by the owner · {formatDate(b.owner_content.edited)}</p> : null}
            </section>
          ) : null}

          {(b.deals ?? []).length ? (
            <section aria-labelledby="deals">
              <h2 id="deals" className="text-2xl font-semibold">Deals</h2>
              <ul className="mt-3 space-y-2">{(b.deals ?? []).map((d, i) => <li key={i} className="rounded-xl border border-border p-4 text-sm">{String(d["title"] ?? d["text"] ?? "Deal")}{d["valid_to"] ? <span className="text-muted-foreground"> · until {formatDate(String(d["valid_to"]))}</span> : null}</li>)}</ul>
            </section>
          ) : null}

          {attrs.length ? (
            <section aria-labelledby="details">
              <h2 id="details" className="text-2xl font-semibold">Good to know</h2>
              <dl className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2">
                {attrs.map(([k, v]) => (
                  <div key={k} className="border-b border-border/60 pb-2">
                    <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{ATTR_LABELS[k]}</dt>
                    <dd className="mt-0.5 text-sm">{(Array.isArray(v) ? v.join(", ") : String(v)).replace(/_/g, " ")}{k === "wheelchair" && b.attributes?.["wheelchair_note"] ? ` · ${String(b.attributes["wheelchair_note"])}` : ""}</dd>
                  </div>
                ))}
              </dl>
              <SourceLine b={b} field="attributes" />
            </section>
          ) : null}

          {(b.history ?? []).length ? (
            <section aria-labelledby="history">
              <h2 id="history" className="text-2xl font-semibold">History</h2>
              <ul className="mt-3 space-y-1 text-sm">{(b.history ?? []).map((h) => <li key={h.year}><span className="font-semibold">{h.year}</span> · {h.event}</li>)}</ul>
            </section>
          ) : null}
        </div>

        <aside className="space-y-5">
          <div className="rounded-2xl border border-border bg-card p-5 text-sm">
            <h2 className="font-sans text-sm font-semibold uppercase tracking-wider text-muted-foreground">Contact</h2>
            <ul className="mt-3 space-y-2.5">
              <li className="flex gap-2"><MapPinned className="size-4 shrink-0 text-muted-foreground" /> <span>{b.address?.street ?? "Address not listed"}{b.address?.town ? `, ${b.address.town}` : ""}</span></li>
              <li className="flex gap-2"><Phone className="size-4 shrink-0 text-muted-foreground" /> {b.phone ? <a href={`tel:${b.phone}`} className="hover:underline">{b.phone}</a> : <span className="text-muted-foreground">No phone listed</span>}</li>
              <li className="flex gap-2"><Globe className="size-4 shrink-0 text-muted-foreground" /> {website ? <a href={website} target="_blank" rel="noopener noreferrer" className="break-all hover:underline">{website.replace(/^https?:\/\//, "").replace(/\/$/, "")}</a> : <span className="text-muted-foreground">Currently no website available</span>}</li>
            </ul>
            <SourceLine b={b} field="phone" />
            {b.payment?.length ? <p className="mt-3 text-muted-foreground">Pays with: {b.payment.join(", ")}</p> : null}
          </div>
          <div className="rounded-2xl border border-border bg-card p-5 text-sm">
            <h2 className="font-sans text-sm font-semibold uppercase tracking-wider text-muted-foreground">About this listing</h2>
            <p className={cn("mt-2", fresh.stale && "text-warning")}>{fresh.label}{b.last_updated ? ` (${formatDate(b.last_updated)})` : ""}</p>
            <div className="mt-3"><ListingOwnership status={data.claimStatus} /></div>
            {data.hasVerifiedOwner ? <p className="mt-1 text-muted-foreground">An authorized business owner has been verified by Locally. This confirms listing access, not a quality rating.</p> : null}
          </div>
          <div className="no-print"><BusinessActions business={b} claimStatus={data.claimStatus} /></div>
        </aside>
      </div>
      <BusinessQuestions key={id} id={id} name={b.name} />
    </div>
  );
}
