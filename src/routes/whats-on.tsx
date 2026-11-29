import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { AlertTriangle } from "lucide-react";
import { pageTitle } from "@/config/brand";
import { getWhatsOn } from "@/lib/town.functions";
import { formatDate, formatDateTime } from "@/lib/format";

const q = queryOptions({ queryKey: ["whats-on"], queryFn: () => getWhatsOn() });

export const Route = createFileRoute("/whats-on")({
  loader: ({ context }) => context.queryClient.ensureQueryData(q),
  head: () => ({
    meta: [
      { title: pageTitle("Events") },
      { name: "description", content: "Upcoming events, active town notices and the latest from local news outlets." },
      { property: "og:title", content: pageTitle("Events") },
      { property: "og:description", content: "Upcoming events, town notices and local news." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: WhatsOn,
});

function WhatsOn() {
  const { data } = useSuspenseQuery(q);
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-ink">Events</p>
      <h1 className="mt-2 text-4xl font-semibold">This week and beyond in {data.town.name}</h1>
      {data.notices.length ? (
        <section aria-labelledby="notices" className="mt-8 rounded-2xl border border-warning/40 bg-warning-soft p-5">
          <h2 id="notices" className="flex items-center gap-2 font-sans text-sm font-semibold"><AlertTriangle className="size-4 text-warning" /> Active notices</h2>
          <ul className="mt-2 space-y-2 text-sm">{data.notices.map((n) => <li key={n.id}>{n.text} <span className="text-muted-foreground">· {n.source}{n.expires ? ` · until ${formatDateTime(n.expires)}` : ""}</span></li>)}</ul>
        </section>
      ) : <p className="mt-8 text-sm text-muted-foreground">No active town notices right now.</p>}
      <div className="mt-10 grid gap-12 lg:grid-cols-[1.6fr_1fr]">
        <section aria-labelledby="events">
          <h2 id="events" className="text-2xl font-semibold">Upcoming events</h2>
          {data.events.length === 0 ? <p className="mt-3 text-muted-foreground">No upcoming events listed.</p> : (
            <ul className="mt-4 space-y-3">
              {data.events.map((e) => (
                <li key={e.id} className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-4 rounded-2xl border border-border bg-card p-4">
                  <div className="rounded-xl bg-secondary p-2 text-center"><p className="text-xs font-semibold uppercase text-accent-ink">{formatDate(e.starts, { month: "short" })}</p><p className="font-display text-2xl font-semibold">{formatDate(e.starts, { day: "numeric" })}</p></div>
                  <div className="min-w-0">
                    <p className="font-display text-lg font-semibold">{e.title}</p>
                    <p className="text-sm text-muted-foreground">{formatDateTime(e.starts)}{e.location ? ` · ${e.location}` : ""}{e.isFree ? " · Free" : ""}</p>
                    {e.status !== "scheduled" ? <p className="mt-1 inline-block rounded-full bg-warning-soft px-2 py-0.5 text-xs font-semibold capitalize">{e.status.replace(/_/g, " ")}{e.previous ? ` (was ${formatDate(e.previous)})` : ""}</p> : null}
                    {e.description ? <p className="mt-1 text-sm">{e.description}</p> : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section id="news" aria-labelledby="news-title" className="scroll-mt-24">
          <h2 id="news-title" className="text-2xl font-semibold">Local news</h2>
          <p className="mt-1 text-sm text-muted-foreground">Tap a headline to read the story.</p>
          <ul className="mt-4 space-y-4">
            {data.news.map((n) => (
              <li key={n.id} className="border-b border-border pb-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{n.outlet} · {formatDate(n.published)}</p>
                <Link to="/news/$storyId" params={{ storyId: n.id }} className="mt-1 block font-semibold hover:text-primary hover:underline">{n.headline}</Link>
                {n.summary ? <p className="mt-1 text-sm text-muted-foreground">{n.summary}</p> : null}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
