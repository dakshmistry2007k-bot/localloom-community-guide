import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { pageTitle } from "@/config/brand";
import { getBusinesses } from "@/lib/town.functions";
import { OpenBadge } from "@/components/site/OpenBadge";
import { ListingOwnership } from "@/components/business/ListingOwnership";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type DirSearch = { q?: string | undefined; category?: string | undefined; neighbourhood?: string | undefined; open?: boolean | undefined; sort?: "relevance" | "name" | "updated" | undefined };
const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.slice(0, 100) : undefined);
function validateDirSearch(raw: Record<string, unknown>): DirSearch {
  const out: DirSearch = {};
  const q = str(raw["q"]), c = str(raw["category"]), n = str(raw["neighbourhood"]);
  if (q) out.q = q;
  if (c) out.category = c;
  if (n) out.neighbourhood = n;
  if (raw["open"] === true || raw["open"] === "true") out.open = true;
  if (raw["sort"] === "name" || raw["sort"] === "updated" || raw["sort"] === "relevance") out.sort = raw["sort"];
  return out;
}

const listQuery = (f: { q?: string; category?: string; neighbourhood?: string }) =>
  queryOptions({ queryKey: ["businesses", f], queryFn: () => getBusinesses({ data: f }) });

export const Route = createFileRoute("/directory")({
  validateSearch: validateDirSearch,
  loaderDeps: ({ search }) => ({ q: search.q || undefined, category: search.category || undefined, neighbourhood: search.neighbourhood || undefined }),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(listQuery(clean(deps))),
  head: () => ({
    meta: [
      { title: pageTitle("Business directory") },
      { name: "description", content: "Search every local business by name or category, see who's open now and how to reach them." },
      { property: "og:title", content: pageTitle("Business directory") },
      { property: "og:description", content: "Every local business, with hours, contact details and where each fact came from." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Directory,
});

function clean<T extends Record<string, string | undefined>>(o: T) {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(o)) if (v) out[k] = v;
  return out as { q?: string; category?: string; neighbourhood?: string };
}

function Directory() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/directory" });
  const filters = clean({ q: search.q || undefined, category: search.category || undefined, neighbourhood: search.neighbourhood || undefined });
  const { data } = useSuspenseQuery(listQuery(filters));
  const [q, setQ] = useState(search.q ?? "");
  useEffect(() => setQ(search.q ?? ""), [search.q]);
  const filtered = search.open ? data.businesses.filter((b) => b.open.state === "open" || b.open.state === "closing_soon") : data.businesses;
  const shown = [...filtered].sort((a, b) => {
    if (search.sort === "name") return a.name.localeCompare(b.name);
    if (search.sort === "updated") return (b.lastUpdated ?? "").localeCompare(a.lastUpdated ?? "") || a.name.localeCompare(b.name);
    if (search.q) {
      const terms = search.q.toLowerCase().trim().split(/\s+/).filter(Boolean);
      const score = (business: typeof a) => {
        const name = business.name.toLowerCase();
        const details = [business.categoryName, business.subcategory, business.description, business.neighbourhoodName]
          .filter(Boolean).join(" ").toLowerCase();
        if (name === search.q?.toLowerCase().trim()) return 0;
        if (name.startsWith(search.q?.toLowerCase().trim() ?? "")) return 1;
        if (terms.every((term) => name.includes(term))) return 2;
        if (terms.every((term) => details.includes(term))) return 3;
        if (terms.some((term) => name.includes(term) || details.includes(term))) return 4;
        return 5;
      };
      const relevance = score(a) - score(b);
      if (relevance !== 0) return relevance;
    }
    return a.name.localeCompare(b.name);
  });
  const set = (patch: { q?: string | undefined; category?: string | undefined; neighbourhood?: string | undefined; open?: boolean | undefined; sort?: "relevance" | "name" | "updated" | undefined }) => navigate({ to: ".", search: (prev) => ({ ...prev, ...patch }), replace: true });

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <header className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-ink">Directory</p>
        <h1 className="mt-2 text-4xl font-semibold">Local businesses in {data.town.name}</h1>
        <p className="mt-3 text-muted-foreground">Listed alphabetically. No business can pay to appear above another.</p>
      </header>

      <form role="search" className="mt-8 flex gap-2" onSubmit={(e) => { e.preventDefault(); void set({ q: q.trim() || undefined }); }}>
        <label htmlFor="dir-q" className="sr-only">Search by name or what they do</label>
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input id="dir-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or what they do" className="h-12 rounded-full bg-card pl-10" />
        </div>
        <Button type="submit" className="h-12 px-6">Search</Button>
      </form>

      <div className="mt-5 flex flex-wrap items-center gap-2" role="group" aria-label="Category">
        <Chip active={!search.category} onClick={() => set({ category: undefined })}>All</Chip>
        {data.town.categories.map((c) => (
          <Chip key={c.id} active={search.category === c.id} onClick={() => set({ category: c.id })}>{c.name}</Chip>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-4 rounded-2xl bg-secondary/70 p-3">
        <label className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">Sort</span>
          <select value={search.sort ?? "relevance"} onChange={(e) => set({ sort: e.target.value as DirSearch["sort"] })} className="h-9 rounded-full border border-input bg-card px-3 text-sm">
            <option value="relevance">Best match</option>
            <option value="name">Name A–Z</option>
            <option value="updated">Recently updated</option>
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">Neighbourhood</span>
          <select value={search.neighbourhood ?? ""} onChange={(e) => set({ neighbourhood: e.target.value || undefined })} className="h-9 rounded-full border border-input bg-card px-3 text-sm">
            <option value="">Anywhere</option>
            {data.town.neighbourhoods.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}
          </select>
        </label>
        <div className="flex items-center gap-2">
          <Switch id="open-now" checked={!!search.open} onCheckedChange={(v) => set({ open: v || undefined })} />
          <Label htmlFor="open-now">Open now</Label>
        </div>
        <p className="text-sm text-muted-foreground" aria-live="polite">{shown.length} result{shown.length === 1 ? "" : "s"}</p>
        {(search.q || search.category || search.neighbourhood || search.open || search.sort) ? (
          <button type="button" onClick={() => { set({ q: undefined, category: undefined, neighbourhood: undefined, open: undefined, sort: undefined }); setQ(""); }} className="ml-auto text-sm font-semibold text-primary hover:underline">Clear filters</button>
        ) : null}
      </div>

      {shown.length === 0 ? (
        <div className="mt-12 rounded-2xl border border-dashed border-border p-10 text-center">
          <p className="font-display text-xl font-semibold">No businesses match that yet</p>
          <p className="mt-2 text-sm text-muted-foreground">Try a broader word, or clear the filters. If {data.town.name} is missing something, that's useful to know too.</p>
          <button type="button" onClick={() => { set({ q: undefined, category: undefined, neighbourhood: undefined, open: undefined, sort: undefined }); setQ(""); }} className="mt-4 inline-block text-sm font-semibold text-primary hover:underline">Clear all filters</button>
        </div>
      ) : (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((b) => (
            <li key={b.id}>
              <Link to="/business/$id" params={{ id: b.id }} className="group flex h-full flex-col rounded-2xl border border-border bg-card p-5 transition-all hover:-translate-y-0.5 hover:shadow-card">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{b.subcategory ?? b.categoryName}</p>
                    <p className="mt-1 break-words font-display text-lg font-semibold group-hover:text-primary">{b.name}</p>
                  </div>
                </div>
                <div className="mt-4 border-t border-border pt-3"><ListingOwnership status={b.claimStatus} /></div>
                <p className="mt-2 line-clamp-2 flex-1 text-sm text-muted-foreground">{b.description ?? "No description yet."}</p>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <OpenBadge status={b.open} />
                  {b.neighbourhoodName ? <span className="text-xs text-muted-foreground">{b.neighbourhoodName}</span> : null}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <Button type="button" variant="outline" onClick={onClick} aria-pressed={active} className={cn("rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors", active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-secondary")}>
      {children}
    </Button>
  );
}
