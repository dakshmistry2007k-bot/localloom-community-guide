import { createFileRoute, Link, notFound, type ErrorComponentProps } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, ExternalLink, Newspaper } from "lucide-react";
import { Button } from "@/components/ui/button";
import { pageTitle } from "@/config/brand";
import { getNewsStory } from "@/lib/town.functions";
import { formatDate, usableUrl } from "@/lib/format";

const storyQuery = (id: string) =>
  queryOptions({
    queryKey: ["news", id],
    queryFn: async () => {
      const s = await getNewsStory({ data: { id } });
      if (!s) throw notFound();
      return s;
    },
  });

export const Route = createFileRoute("/news/$storyId")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(storyQuery(params.storyId)),
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: pageTitle(loaderData.headline) },
          { name: "description", content: loaderData.summary ?? loaderData.headline },
          { property: "og:title", content: loaderData.headline },
          { property: "og:description", content: loaderData.summary ?? loaderData.headline },
          { property: "og:type", content: "article" },
          { name: "twitter:card", content: "summary" },
        ]
      : [{ title: pageTitle("Local news") }, { name: "robots", content: "noindex" }],
  }),
  component: StoryPage,
  notFoundComponent: () => (
    <div className="mx-auto max-w-2xl px-4 py-20 text-center">
      <h1 className="text-3xl font-semibold">Story not found</h1>
      <p className="mt-2 text-muted-foreground">This news story may have been removed.</p>
      <Link to="/whats-on" hash="news" className="mt-6 inline-block font-semibold text-primary hover:underline">See all local news</Link>
    </div>
  ),
  errorComponent: ({ error }: ErrorComponentProps) => (
    <div className="mx-auto max-w-2xl px-4 py-20 text-center">
      <h1 className="text-2xl font-semibold">This story didn't load</h1>
      <p className="mt-2 text-muted-foreground">{error instanceof Error ? error.message : "Please try again."}</p>
    </div>
  ),
});

function StoryPage() {
  const { storyId } = Route.useParams();
  const { data: s } = useSuspenseQuery(storyQuery(storyId));
  const original = usableUrl(s.url);
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <Link to="/whats-on" hash="news" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"><ArrowLeft className="size-4" /> All local news</Link>
      <p className="mt-6 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-accent-ink">
        <Newspaper className="size-4" aria-hidden="true" /> {s.outlet}{s.section ? ` · ${s.section.replace(/_/g, " ")}` : ""}
      </p>
      <h1 className="mt-3 text-4xl font-semibold leading-tight">{s.headline}</h1>
      <p className="mt-3 text-sm text-muted-foreground">{formatDate(s.published, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}{s.byline ? ` · By ${s.byline}` : ""}</p>
      {s.summary ? <p className="mt-8 text-lg leading-relaxed">{s.summary}</p> : null}
      <div className="mt-8 rounded-2xl border border-border bg-card p-5 text-sm">
        {original ? (
          <Button asChild><a href={original} target="_blank" rel="noopener noreferrer"><ExternalLink /> Read the full story at {s.outlet}</a></Button>
        ) : (
          <p className="text-muted-foreground">This is the summary shared by {s.outlet}{s.outletKind ? `, a local ${s.outletKind}` : ""}. The full article isn't available online yet.</p>
        )}
      </div>
      {s.more.length ? (
        <section aria-labelledby="more-news" className="mt-12">
          <h2 id="more-news" className="text-xl font-semibold">More local news</h2>
          <ul className="mt-4 divide-y divide-border">
            {s.more.map((m) => (
              <li key={m.id} className="py-3">
                <Link to="/news/$storyId" params={{ storyId: m.id }} className="font-semibold hover:text-primary hover:underline">{m.headline}</Link>
                <p className="text-xs text-muted-foreground">{formatDate(m.published)}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </article>
  );
}
