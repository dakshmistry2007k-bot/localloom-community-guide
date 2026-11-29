import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { MessageSquare, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { pageTitle } from "@/config/brand";
import { getPosts } from "@/lib/town.functions";
import { formatDate, POST_KINDS } from "@/lib/format";
import { cn } from "@/lib/utils";

const postsQuery = (kind?: string) => queryOptions({ queryKey: ["posts", kind ?? "all"], queryFn: () => getPosts({ data: kind ? { kind } : {} }) });

export const Route = createFileRoute("/board/")({
  validateSearch: (raw: Record<string, unknown>): { kind?: string | undefined } => (typeof raw["kind"] === "string" && raw["kind"] ? { kind: raw["kind"].slice(0, 40) } : {}),
  loaderDeps: ({ search }) => ({ kind: search.kind || undefined }),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(postsQuery(deps.kind)),
  head: () => ({
    meta: [
      { title: pageTitle("Community discussions") },
      { name: "description", content: "Lost pets, road closures, things to borrow and neighbours helping neighbours. Every post is checked before it appears." },
      { property: "og:title", content: pageTitle("Community discussions") },
      { property: "og:description", content: "The town's own noticeboard, moderated by people who live here." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Board,
});

function Board() {
  const { kind } = Route.useSearch();
  const { data } = useSuspenseQuery(postsQuery(kind || undefined));
  const navigate = useNavigate({ from: "/board/" });
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <header className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-ink">Community discussions</p>
          <h1 className="mt-2 text-4xl font-semibold">What neighbours are saying</h1>
          <p className="mt-2 text-muted-foreground">Every post is read by a moderator before it goes up.</p>
        </div>
        <Button asChild className="rounded-full"><Link to="/board/new"><Plus /> New post</Link></Button>
      </header>
      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Post type">
        {[["", "All"], ...Object.entries(POST_KINDS)].map(([k, label]) => (
          <button key={k} type="button" aria-pressed={(kind ?? "") === k} onClick={() => navigate({ to: ".", search: { kind: k || undefined } })}
            className={cn("rounded-full border px-3.5 py-1.5 text-sm font-medium", (kind ?? "") === k ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-secondary")}>{label}</button>
        ))}
      </div>
      {data.length === 0 ? <p className="mt-10 text-muted-foreground">No posts of this type yet.</p> : (
        <ul className="mt-8 divide-y divide-border rounded-2xl border border-border bg-card">
          {data.map((p) => (
            <li key={p.id}>
              <Link to="/board/$postId" params={{ postId: p.id }} className="block p-5 transition-colors hover:bg-secondary/50">
                <p className="text-xs font-semibold text-muted-foreground"><span className="text-accent-ink">{POST_KINDS[p.kind] ?? p.kind}</span> · {p.author} · {formatDate(p.created_at)}</p>
                <p className="mt-1 font-display text-lg font-semibold">{p.title}</p>
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{p.body}</p>
                <p className="mt-2 inline-flex items-center gap-1 text-xs text-muted-foreground"><MessageSquare className="size-3.5" /> {p.replyCount} repl{p.replyCount === 1 ? "y" : "ies"}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
