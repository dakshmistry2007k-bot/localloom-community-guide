import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  CalendarDays,
  Compass,
  HeartHandshake,
  Newspaper,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
  Users,
  AlertTriangle,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BRAND, pageTitle } from "@/config/brand";
import { getHome } from "@/lib/town.functions";
import { formatDate, formatDateTime, POST_KINDS } from "@/lib/format";

const homeQuery = queryOptions({ queryKey: ["home"], queryFn: () => getHome() });

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: pageTitle() },
      { name: "description", content: `${BRAND.slogan} Find independent businesses, events, local news and community updates in one trustworthy place.` },
      { property: "og:title", content: pageTitle() },
      { property: "og:description", content: BRAND.shortDescription },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(homeQuery),
  component: Home,
});

function Home() {
  const { data } = useSuspenseQuery(homeQuery);
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const townLine = [data.town.name, data.town.province].filter(Boolean).join(", ");

  return (
    <>
      <section className="home-hero relative isolate overflow-hidden bg-hero text-primary-foreground">
        <div className="home-hero-pattern pointer-events-none absolute inset-0 -z-10" aria-hidden="true" />
        <div className="mx-auto grid max-w-7xl gap-10 px-4 pb-16 pt-14 sm:px-6 md:grid-cols-[minmax(0,1.2fr)_minmax(18rem,.8fr)] md:items-center md:pb-24 md:pt-20 lg:px-8">
          <div className="max-w-3xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-primary-foreground/20 bg-primary-foreground/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-primary-foreground/85">
              <Sparkles className="size-3.5 text-accent" aria-hidden="true" /> The local guide to {townLine}
            </p>
            <h1 className="mt-6 max-w-3xl text-5xl font-semibold leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl">
              Your town. <span className="font-normal italic text-accent">All together.</span>
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-primary-foreground/80 sm:text-xl">
              {BRAND.slogan} Find independent businesses, see what is happening, and stay connected to the people and places that make {data.town.name} feel like home.
            </p>

            <form
              className="mt-8 flex max-w-2xl items-center gap-2 rounded-2xl bg-card p-2 shadow-2xl shadow-black/20 sm:rounded-full"
              onSubmit={(event) => {
                event.preventDefault();
                void navigate({ to: "/directory", search: { q: q.trim() || undefined } });
              }}
              role="search"
            >
              <label htmlFor="home-search" className="sr-only">Search local businesses</label>
              <div className="flex min-w-0 flex-1 items-center gap-3 pl-3 text-foreground sm:pl-4">
                <Search className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                <Input
                  id="home-search"
                  value={q}
                  onChange={(event) => setQ(event.target.value)}
                  placeholder="Try bakery, bike repair, hair salon…"
                  className="h-12 min-w-0 border-0 bg-transparent px-0 text-base shadow-none focus-visible:ring-0"
                />
              </div>
              <Button type="submit" size="lg" className="h-12 rounded-full px-6">Search</Button>
            </form>

            <div className="mt-6 flex flex-wrap gap-2" aria-label="Popular categories">
              {data.town.categories.slice(0, 6).map((category) => (
                <Link
                  key={category.id}
                  to="/directory"
                  search={{ category: category.id }}
                  className="rounded-full border border-primary-foreground/20 bg-primary-foreground/[0.06] px-3.5 py-2 text-sm text-primary-foreground/90 transition-colors hover:border-primary-foreground/40 hover:bg-primary-foreground/15"
                >
                  {category.name}
                </Link>
              ))}
            </div>
          </div>

          <div className="mx-auto w-full max-w-md md:ml-auto">
            <div className="rounded-[2rem] border border-primary-foreground/15 bg-primary-foreground/[0.08] p-3 shadow-2xl shadow-black/20 backdrop-blur-sm">
              <div className="rounded-[1.5rem] bg-card p-6 text-card-foreground sm:p-7">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">A better way to find local</span>
                  <span className="rounded-full bg-accent-soft px-2.5 py-1 text-xs font-semibold text-accent-ink">Made for the town</span>
                </div>
                <div className="mt-6 space-y-5">
                  <QuickLink icon={<Store className="size-5" />} title="Independent businesses" description="Browse useful details, hours and ways to get in touch." to="/directory" />
                  <QuickLink icon={<CalendarDays className="size-5" />} title="Events and town notices" description="See what is coming up and what residents should know." to="/whats-on" />
                  <QuickLink icon={<Users className="size-5" />} title="Community conversations" description="Catch up on the latest approved neighbourhood posts." to="/board" />
                </div>
                <div className="mt-7 border-t border-border pt-5">
                  <p className="flex items-center gap-2 text-sm font-semibold"><ShieldCheck className="size-4 text-primary" /> Built around useful, checkable information</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">No paid placement. Listing details show sources where available, and residents can flag information that needs correcting.</p>
                </div>
              </div>
            </div>
            <p className="mt-4 text-center text-xs text-primary-foreground/60">A town portal, not another feed to keep up with.</p>
          </div>
        </div>
      </section>

      {data.notices.length > 0 ? (
        <section className="relative z-10 mx-auto -mt-5 max-w-7xl px-4 sm:px-6 lg:px-8" aria-label="Active town notices">
          <div className="rounded-2xl border border-warning/40 bg-warning-soft p-4 shadow-card sm:p-5">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 rounded-full bg-warning/15 p-2"><AlertTriangle className="size-4 text-warning" aria-hidden="true" /></span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold">Active town notices</p>
                  <Link to="/whats-on" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">All notices <ArrowRight className="size-3.5" /></Link>
                </div>
                <ul className="mt-2 grid gap-2 text-sm md:grid-cols-2">
                  {data.notices.slice(0, 4).map((notice) => (
                    <li key={notice.id} className="min-w-0">
                      <p className="font-medium">{notice.text}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{notice.source}{notice.expires ? ` · until ${formatDateTime(notice.expires)}` : ""}</p>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      <section className="mx-auto max-w-7xl px-4 pb-4 pt-16 sm:px-6 lg:px-8">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-ink">Explore your town</p>
            <h2 className="mt-2 text-3xl font-semibold sm:text-4xl">Start with what matters today.</h2>
          </div>
          <Link to="/directory" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">Explore the directory <ArrowRight className="size-4" /></Link>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <FeatureCard icon={<Compass className="size-5" />} eyebrow="Find your next favourite" title="Shop local" description="Discover independent shops, services, places to eat and people who know the community." to="/directory" action="Browse businesses" />
          <FeatureCard icon={<CalendarDays className="size-5" />} eyebrow="Make a plan" title="See what’s on" description="Find upcoming events, active town notices and the latest local headlines." to="/whats-on" action="Explore events" />
          <FeatureCard icon={<HeartHandshake className="size-5" />} eyebrow="Stay in the loop" title="Be part of it" description="Read neighbourhood updates and join the conversation when you are ready." to="/board" action="Visit the board" />
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.35fr_1fr] lg:px-8">
        <div>
          <SectionHeading eyebrow="On the calendar" title={`Coming up in ${data.town.name}`} to="/whats-on" cta="All events" />
          {data.events.length === 0 ? (
            <EmptyMessage>No upcoming events are listed right now.</EmptyMessage>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {data.events.slice(0, 4).map((event) => (
                <li key={event.id} className="group rounded-2xl border border-border bg-card p-5 transition-all hover:-translate-y-0.5 hover:shadow-card">
                  <p className="text-xs font-semibold uppercase tracking-wider text-accent-ink">{formatDateTime(event.starts)}</p>
                  <p className="mt-2 font-display text-xl font-semibold leading-snug">{event.title}</p>
                  {event.location ? <p className="mt-2 text-sm text-muted-foreground">{event.location}</p> : null}
                  {event.status && event.status !== "scheduled" ? <p className="mt-3 inline-block rounded-full bg-warning-soft px-2.5 py-1 text-xs font-semibold capitalize">{event.status.replace(/_/g, " ")}</p> : null}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <SectionHeading eyebrow="From your neighbours" title="On the community board" to="/board" cta="Open the board" />
          {data.posts.length === 0 ? (
            <EmptyMessage>No community posts are available yet.</EmptyMessage>
          ) : (
            <ul className="space-y-3">
              {data.posts.slice(0, 4).map((post) => (
                <li key={post.id}>
                  <Link to="/board/$postId" params={{ postId: post.id }} className="group block rounded-2xl border border-border bg-card p-4 transition-all hover:border-primary/40 hover:shadow-card">
                    <p className="text-xs font-semibold text-muted-foreground">{POST_KINDS[post.kind] ?? post.kind} · {formatDate(post.created_at)}</p>
                    <p className="mt-1 font-semibold group-hover:text-primary">{post.title}</p>
                    {post.body ? <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{post.body}</p> : null}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8" aria-labelledby="local-news">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-ink">Stay informed</p>
            <h2 id="local-news" className="mt-2 text-3xl font-semibold">Local news, in context.</h2>
          </div>
          <Link to="/whats-on" hash="news" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">More local news <ArrowRight className="size-4" /></Link>
        </div>
        {data.news.length === 0 ? <EmptyMessage>No local news stories are listed right now.</EmptyMessage> : (
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {data.news.slice(0, 4).map((story) => (
              <li key={story.id} className="h-full">
                <Link to="/news/$storyId" params={{ storyId: story.id }} className="group flex h-full flex-col rounded-2xl border border-border bg-card p-5 transition-all hover:-translate-y-0.5 hover:shadow-card">
                  <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground"><Newspaper className="size-3.5" /> {story.outlet}</span>
                  <span className="mt-3 flex-1 font-display text-lg font-semibold leading-snug group-hover:text-primary">{story.headline}</span>
                  {story.summary ? <span className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">{story.summary}</span> : null}
                  <span className="mt-4 text-xs text-muted-foreground">{formatDate(story.published)}</span>
                  <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary">Read story <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" /></span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-[2rem] bg-secondary p-7 sm:p-10 lg:p-12">
          <div className="pointer-events-none absolute -right-12 -top-16 size-64 rounded-full border-[36px] border-primary/5" aria-hidden="true" />
          <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl">
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-accent-ink"><Store className="size-4" /> For local business owners</p>
              <h2 className="mt-3 text-3xl font-semibold sm:text-4xl">Your business belongs in the local picture.</h2>
              <p className="mt-3 max-w-xl text-muted-foreground">Apply for a free listing. Locally checks each application against a clear small-business policy, and an administrator makes the final decision.</p>
            </div>
            <Button asChild size="lg" className="shrink-0 rounded-full px-6"><Link to="/add-business">Add your business <ArrowRight className="size-4" /></Link></Button>
          </div>
        </div>
      </section>
    </>
  );
}

function QuickLink({ icon, title, description, to }: { icon: ReactNode; title: string; description: string; to: "/directory" | "/whats-on" | "/board" }) {
  return (
    <Link to={to} className="group flex items-start gap-4 rounded-xl p-2 transition-colors hover:bg-secondary/70">
      <span className="rounded-xl bg-accent-soft p-3 text-accent-ink">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold group-hover:text-primary">{title}</span>
        <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">{description}</span>
      </span>
      <ArrowRight className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1" />
    </Link>
  );
}

function FeatureCard({ icon, eyebrow, title, description, to, action }: { icon: ReactNode; eyebrow: string; title: string; description: string; to: "/directory" | "/whats-on" | "/board"; action: string }) {
  return (
    <Link to={to} className="group rounded-2xl border border-border bg-card p-6 transition-all hover:-translate-y-1 hover:border-primary/35 hover:shadow-card">
      <span className="inline-flex rounded-xl bg-accent-soft p-3 text-accent-ink">{icon}</span>
      <p className="mt-5 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">{eyebrow}</p>
      <h3 className="mt-1 text-2xl font-semibold group-hover:text-primary">{title}</h3>
      <p className="mt-2 min-h-16 text-sm leading-relaxed text-muted-foreground">{description}</p>
      <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary">{action} <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" /></span>
    </Link>
  );
}

function SectionHeading({ eyebrow, title, to, cta }: { eyebrow: string; title: string; to: "/whats-on" | "/board"; cta: string }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-ink">{eyebrow}</p>
        <h2 className="mt-1 text-2xl font-semibold sm:text-3xl">{title}</h2>
      </div>
      <Link to={to} className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-primary hover:underline">{cta} <ArrowRight className="size-3.5" /></Link>
    </div>
  );
}

function EmptyMessage({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl border border-dashed border-border bg-card/60 p-6 text-sm text-muted-foreground">{children}</p>;
}
