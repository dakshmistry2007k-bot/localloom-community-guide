import { TOWN } from "@/config/brand";
import { getOpenStatus } from "./hours";
import { publicClient } from "./supabase-public.server";
import type { BusinessData, OpenStatus } from "./types";

export type BusinessCard = {
  id: string; name: string; category: string; categoryName: string; subcategory: string | null;
  description: string | null; neighbourhood: string | null; neighbourhoodName: string | null; street: string | null;
  claimStatus: string; open: OpenStatus; tags: string[]; lastUpdated: string | null;
};

export async function loadTown() {
  const sb = publicClient();
  const [town, cats, hoods] = await Promise.all([
    sb.from("town_settings").select("id,name,data").eq("id", TOWN.id).maybeSingle(),
    sb.from("categories").select("id,name").order("name"),
    sb.from("neighbourhoods").select("id,name").order("name"),
  ]);
  if (town.error || cats.error || hoods.error) throw new Error("Could not load town data");
  const d = (town.data?.data ?? {}) as Record<string, unknown>;
  return {
    name: town.data?.name ?? TOWN.fallbackName,
    summary: typeof d["summary"] === "string" ? (d["summary"] as string) : null,
    nickname: typeof d["nickname"] === "string" ? (d["nickname"] as string) : null,
    province: typeof d["province"] === "string" ? (d["province"] as string) : null,
    timezone: typeof d["timezone"] === "string" ? (d["timezone"] as string) : TOWN.timezone,
    categories: cats.data ?? [],
    neighbourhoods: hoods.data ?? [],
  };
}

export async function loadBusinesses(filters: { q?: string | undefined; category?: string | undefined; neighbourhood?: string | undefined }) {
  const sb = publicClient();
  const town = await loadTown();
  const { data, error } = await sb.from("businesses").select("id,name,category_id,neighbourhood_id,claim_status,data").order("name");
  if (error) throw new Error("Could not load businesses");
  const now = new Date();
  const catName = new Map(town.categories.map((c) => [c.id, c.name]));
  const hoodName = new Map(town.neighbourhoods.map((n) => [n.id, n.name]));
  const terms = (filters.q ?? "").toLowerCase().split(/\s+/).filter(Boolean);
  const cards: BusinessCard[] = [];
  for (const row of data ?? []) {
    const b = row.data as unknown as BusinessData;
    if (filters.category && row.category_id !== filters.category) continue;
    if (filters.neighbourhood && row.neighbourhood_id !== filters.neighbourhood) continue;
    if (terms.length) {
      const hay = [b.name, b.subcategory, b.description, catName.get(b.category), ...(b.tags ?? []), ...((b as { cuisine?: string[] }).cuisine ?? [])]
        .filter(Boolean).join(" ").toLowerCase();
      if (!terms.every((t) => hay.includes(t))) continue;
    }
    cards.push({
      id: row.id, name: row.name, category: row.category_id ?? "", categoryName: catName.get(row.category_id ?? "") ?? "",
      subcategory: b.subcategory ?? null, description: b.description ?? null,
      neighbourhood: row.neighbourhood_id, neighbourhoodName: hoodName.get(row.neighbourhood_id ?? "") ?? null,
      street: b.address?.street ?? null, claimStatus: row.claim_status, open: getOpenStatus(b, now, town.timezone),
      tags: b.tags ?? [], lastUpdated: b.last_updated ?? null,
    });
  }
  // Name search: exact name matches first, otherwise alphabetical. No paid placement.
  if (terms.length) {
    const q = terms.join(" ");
    cards.sort((a, c) => Number(c.name.toLowerCase().includes(q)) - Number(a.name.toLowerCase().includes(q)));
  }
  return { town, businesses: cards, checkedAt: now.toISOString() };
}

export async function loadBusiness(id: string) {
  const sb = publicClient();
  const town = await loadTown();
  const { data, error } = await sb.from("businesses").select("id,name,category_id,neighbourhood_id,claim_status,data,updated_at").eq("id", id).maybeSingle();
  if (error) throw new Error("Could not load business");
  if (!data) return null;
  const b = data.data as unknown as BusinessData;
  // Public business pages only need to know whether an owner has been verified.
  // Do not expose the associated resident's personal display name on a public listing.
  const roles = await sb.from("business_roles").select("role,verified").eq("business_id", id);
  const now = new Date();
  return {
    town,
    business: b,
    categoryName: town.categories.find((c) => c.id === data.category_id)?.name ?? "",
    neighbourhoodName: town.neighbourhoods.find((n) => n.id === data.neighbourhood_id)?.name ?? null,
    claimStatus: data.claim_status,
    hasVerifiedOwner: (roles.data ?? []).some((role) => role.role === "owner" && role.verified),
    open: getOpenStatus(b, now, town.timezone),
    checkedAt: now.toISOString(),
  };
}

export async function loadHome() {
  const sb = publicClient();
  const nowIso = new Date().toISOString();
  const [town, events, posts, notices, news] = await Promise.all([
    loadTown(),
    sb.from("events").select("id,title,starts,ends,event_status,data").gte("ends", nowIso).neq("event_status", "cancelled").order("starts").limit(6),
    sb.from("board_posts").select("id,kind,title,body,created_at,neighbourhood_id").eq("status", "approved").order("created_at", { ascending: false }).limit(4),
    sb.from("notices").select("id,kind,issued,expires,resolved,neighbourhood_id,data").lte("issued", nowIso).order("issued", { ascending: false }).limit(40),
    sb.from("news_stories").select("id,outlet_id,published,data").order("published", { ascending: false }).limit(4),
  ]);
  const outlets = await sb.from("news_outlets").select("id,name");
  const activeNotices = (notices.data ?? []).filter(
    (n) => (!n.expires || n.expires > nowIso) && (!n.resolved || n.resolved > nowIso),
  );
  return {
    town,
    events: (events.data ?? []).map((e) => ({ id: e.id, title: e.title, starts: e.starts, ends: e.ends, status: e.event_status, location: ((e.data as Record<string, unknown>)["location_text"] as string | null) ?? null })),
    posts: posts.data ?? [],
    notices: activeNotices.map((n) => ({ id: n.id, kind: n.kind, issued: n.issued, expires: n.expires, text: ((n.data as Record<string, unknown>)["text"] as string) ?? "", severity: ((n.data as Record<string, unknown>)["severity"] as string) ?? null, source: ((n.data as Record<string, unknown>)["source"] as string) ?? null })),
    news: (news.data ?? []).map((s) => {
      const d = s.data as Record<string, unknown>;
      return { id: s.id, headline: String(d["headline"] ?? ""), summary: (d["summary"] as string) ?? null, url: (d["url"] as string) ?? null, published: s.published, outlet: outlets.data?.find((o) => o.id === s.outlet_id)?.name ?? "" };
    }),
  };
}

export async function loadPosts(kind?: string) {
  const sb = publicClient();
  let query = sb.from("board_posts").select("id,author_id,kind,title,body,created_at,neighbourhood_id,reaction_counts").eq("status", "approved").order("created_at", { ascending: false }).limit(60);
  if (kind) query = query.eq("kind", kind);
  const { data, error } = await query;
  if (error) throw new Error("Could not load posts");
  const ids = (data ?? []).map((p) => p.id);
  const replies = ids.length ? await sb.from("replies").select("post_id").in("post_id", ids).eq("status", "visible") : { data: [] as { post_id: string }[] };
  const counts = new Map<string, number>();
  for (const r of replies.data ?? []) counts.set(r.post_id, (counts.get(r.post_id) ?? 0) + 1);
  const names = await namesFor((data ?? []).map((p) => p.author_id));
  return (data ?? []).map((p) => ({ ...p, author: names.get(p.author_id) ?? "Neighbour", replyCount: counts.get(p.id) ?? 0 }));
}

async function namesFor(ids: string[]) {
  const uniq = [...new Set(ids)];
  if (!uniq.length) return new Map<string, string>();
  const { data } = await publicClient().from("profiles").select("id,display_name").in("id", uniq);
  return new Map((data ?? []).map((p) => [p.id, p.display_name]));
}

export async function loadPost(id: string) {
  const sb = publicClient();
  const { data: post } = await sb.from("board_posts").select("id,author_id,kind,title,body,created_at,neighbourhood_id,reaction_counts,links,image_paths").eq("id", id).eq("status", "approved").maybeSingle();
  if (!post) return null;
  const { data: replies } = await sb.from("replies").select("id,parent_reply_id,depth,author_id,created_at,text,status").eq("post_id", id).order("created_at");
  const names = await namesFor([post.author_id, ...(replies ?? []).map((r) => r.author_id)]);
  const town = await loadTown();
  return {
    post: { ...post, author: names.get(post.author_id) ?? "Neighbour" },
    neighbourhoodName: town.neighbourhoods.find((n) => n.id === post.neighbourhood_id)?.name ?? null,
    replies: (replies ?? []).map((r) => ({ ...r, author: r.status === "removed" ? "Removed" : names.get(r.author_id) ?? "Neighbour" })),
    townName: town.name,
  };
}

export async function loadWhatsOn() {
  const sb = publicClient();
  const nowIso = new Date().toISOString();
  const [town, events, notices, stories, outlets] = await Promise.all([
    loadTown(),
    sb.from("events").select("id,title,starts,ends,event_status,data").gte("ends", nowIso).order("starts").limit(60),
    sb.from("notices").select("id,kind,issued,expires,resolved,neighbourhood_id,data").lte("issued", nowIso).order("issued", { ascending: false }).limit(60),
    sb.from("news_stories").select("id,outlet_id,published,data").order("published", { ascending: false }).limit(20),
    sb.from("news_outlets").select("id,name,data"),
  ]);
  return {
    town,
    // Cancelled events are kept off the list; postponed or moved ones stay with their status shown.
    events: (events.data ?? []).filter((e) => e.event_status !== "cancelled").map((e) => {
      const d = e.data as Record<string, unknown>;
      return { id: e.id, title: e.title, starts: e.starts, ends: e.ends, status: e.event_status ?? "scheduled", description: (d["description"] as string) ?? null, location: (d["location_text"] as string) ?? null, isFree: d["is_free"] === true, previous: (Array.isArray(d["previous_starts"]) ? ((d["previous_starts"] as string[]).at(-1) ?? null) : ((d["previous_starts"] as string | null) ?? null)), rsvpUrl: (d["rsvp_url"] as string | null) ?? null, onlineUrl: (d["online_url"] as string | null) ?? null };
    }),
    notices: (notices.data ?? []).filter((n) => (!n.expires || n.expires > nowIso) && (!n.resolved || n.resolved > nowIso)).map((n) => {
      const d = n.data as Record<string, unknown>;
      return { id: n.id, kind: n.kind, text: String(d["text"] ?? ""), street: (d["street"] as string) ?? null, source: (d["source"] as string) ?? null, issued: n.issued, expires: n.expires };
    }),
    news: (stories.data ?? []).map((s) => {
      const d = s.data as Record<string, unknown>;
      return { id: s.id, headline: String(d["headline"] ?? ""), summary: (d["summary"] as string) ?? null, url: (d["url"] as string) ?? null, published: s.published, outlet: outlets.data?.find((o) => o.id === s.outlet_id)?.name ?? "" };
    }),
  };
}

export async function loadNewsStory(id: string) {
  const sb = publicClient();
  const story = await sb.from("news_stories").select("id,outlet_id,published,data").eq("id", id).maybeSingle();
  if (story.error) throw new Error("Could not load story");
  if (!story.data) return null;
  const d = story.data.data as Record<string, unknown>;
  const [outlet, more] = await Promise.all([
    story.data.outlet_id ? sb.from("news_outlets").select("id,name,data").eq("id", story.data.outlet_id).maybeSingle() : Promise.resolve({ data: null }),
    sb.from("news_stories").select("id,published,data").neq("id", id).order("published", { ascending: false }).limit(4),
  ]);
  const od = (outlet.data?.data ?? {}) as Record<string, unknown>;
  return {
    id: story.data.id,
    headline: String(d["headline"] ?? ""),
    summary: (d["summary"] as string) ?? null,
    section: (d["section"] as string) ?? null,
    byline: (d["byline"] as string) ?? null,
    published: story.data.published,
    url: (d["url"] as string) ?? null,
    outlet: outlet.data?.name ?? "",
    outletKind: (od["kind"] as string) ?? null,
    outletWebsite: (od["website"] as string) ?? null,
    more: (more.data ?? []).map((m) => ({ id: m.id, published: m.published, headline: String((m.data as Record<string, unknown>)["headline"] ?? "") })),
  };
}
