import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { formatDateTime } from "@/lib/format";
import { pageTitle } from "@/config/brand";

export const Route = createFileRoute("/account")({
  head: () => ({
    meta: [
      { title: pageTitle("My account") },
      { name: "description", content: "Your posts, claims and suggestions." },
      { property: "og:title", content: pageTitle("My account") },
      { property: "og:description", content: "Your posts, claims and suggestions." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Account,
});

const STATUS: Record<string, string> = { pending: "Waiting for review", approved: "Approved", rejected: "Not approved", visible: "Published", hidden_pending_review: "Waiting for review", removed: "Removed" };

function Account() {
  const { session, ready, me } = useAuth();
  const pid = me?.profileId;
  const q = useQuery({
    queryKey: ["my-stuff", pid],
    enabled: !!pid,
    queryFn: async () => {
      const [posts, items, biz] = await Promise.all([
        supabase.from("board_posts").select("id,title,status,created_at,rejection_reason").eq("author_id", pid!).order("created_at", { ascending: false }),
        supabase.from("review_items").select("id,kind,business_id,status,submitted_at,decision_reason").eq("submitted_by", pid!).order("submitted_at", { ascending: false }),
        me!.ownedBusinessIds.length ? supabase.from("businesses").select("id,name").in("id", me!.ownedBusinessIds) : Promise.resolve({ data: [] as { id: string; name: string }[] }),
      ]);
      return { posts: posts.data ?? [], items: items.data ?? [], businesses: biz.data ?? [] };
    },
  });
  if (!ready) return null;
  if (!session) return <div className="mx-auto max-w-xl px-4 py-20 text-center"><h1 className="text-3xl font-semibold">Sign in to see your account</h1><Button asChild className="mt-6"><Link to="/login" search={{ next: "/account" }}>Sign in</Link></Button></div>;
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <h1 className="text-4xl font-semibold">Hello, {me?.displayName ?? "neighbour"}</h1>
      <p className="mt-2 text-muted-foreground">Roles: {me?.roles.join(", ") || "resident"}</p>
      <div className="mt-4 flex flex-wrap gap-2"><Button asChild size="sm" variant="outline"><Link to="/applications">My business applications</Link></Button><Button asChild size="sm" variant="outline"><Link to="/add-business">Add your business</Link></Button></div>
      {q.data?.businesses.length ? (
        <section className="mt-10">
          <h2 className="text-2xl font-semibold">Your businesses</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">{q.data.businesses.map((b) => <li key={b.id}><Link to="/business/$id" params={{ id: b.id }} className="block rounded-xl border border-border bg-card p-4 font-semibold hover:shadow-card">{b.name} <span className="block text-sm font-normal text-muted-foreground">Verified owner · edits go live</span></Link></li>)}</ul>
        </section>
      ) : null}
      <section className="mt-10">
        <h2 className="text-2xl font-semibold">Your board posts</h2>
        {q.data?.posts.length ? <ul className="mt-3 divide-y divide-border rounded-2xl border border-border bg-card">{q.data.posts.map((p) => (
          <li key={p.id} className="grid gap-1 p-4 sm:grid-cols-[minmax(0,1fr)_auto]">
            <span className="min-w-0">{p.status === "approved" ? <Link to="/board/$postId" params={{ postId: p.id }} className="font-semibold hover:underline">{p.title}</Link> : <span className="font-semibold">{p.title}</span>}<span className="block text-xs text-muted-foreground">{formatDateTime(p.created_at)}{p.rejection_reason ? ` · Reason: ${p.rejection_reason}` : ""}</span></span>
            <span className="text-sm text-muted-foreground">{STATUS[p.status] ?? p.status}</span>
          </li>))}</ul> : <p className="mt-3 text-muted-foreground">No posts yet. <Link to="/board/new" className="font-semibold text-primary">Write one</Link></p>}
      </section>
      <section className="mt-10">
        <h2 className="text-2xl font-semibold">Your claims and suggestions</h2>
        {q.data?.items.length ? <ul className="mt-3 divide-y divide-border rounded-2xl border border-border bg-card">{q.data.items.map((i) => (
          <li key={i.id} className="grid gap-1 p-4 sm:grid-cols-[minmax(0,1fr)_auto]">
            <span className="min-w-0"><span className="font-semibold">{i.kind.replace(/_/g, " ")}</span>{i.business_id ? <> · <Link to="/business/$id" params={{ id: i.business_id }} className="hover:underline">{i.business_id}</Link></> : null}<span className="block text-xs text-muted-foreground">{formatDateTime(i.submitted_at)}{i.decision_reason ? ` · ${i.decision_reason}` : ""}</span></span>
            <span className="text-sm text-muted-foreground">{STATUS[i.status] ?? i.status}</span>
          </li>))}</ul> : <p className="mt-3 text-muted-foreground">Nothing yet.</p>}
      </section>
    </div>
  );
}
