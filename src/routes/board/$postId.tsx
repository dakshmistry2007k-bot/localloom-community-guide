import { createFileRoute, Link, notFound, type ErrorComponentProps } from "@tanstack/react-router";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";
import { ShareDialog } from "@/components/site/ShareDialog";
import { ImageGallery } from "@/components/media/ImageUploader";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { getPost } from "@/lib/town.functions";
import { formatDateTime, POST_KINDS } from "@/lib/format";
import { BRAND, pageTitle } from "@/config/brand";
import { cn } from "@/lib/utils";

const postQuery = (id: string) => queryOptions({
  queryKey: ["post", id],
  queryFn: async () => { const r = await getPost({ data: { id } }); if (!r) throw notFound(); return r; },
});

export const Route = createFileRoute("/board/$postId")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(postQuery(params.postId)),
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: pageTitle("Board post") }, { name: "robots", content: "noindex" }] };
    const p = loaderData.post;
    const title = `${p.title} · ${loaderData.townName} community discussions`;
    const desc = p.body.length > 180 ? `${p.body.slice(0, 177)}…` : p.body;
    return {
      meta: [
        { title: pageTitle(p.title) },
        { name: "description", content: desc },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
        { property: "og:type", content: "article" },
        { property: "og:site_name", content: BRAND.name },
        { name: "twitter:card", content: "summary" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: desc },
      ],
    };
  },
  component: PostPage,
  errorComponent: ({ error }: ErrorComponentProps) => <div className="mx-auto max-w-3xl px-4 py-20 text-center"><h1 className="text-2xl font-semibold">This post didn't load</h1><p className="mt-2 text-muted-foreground">{error instanceof Error ? error.message : ""}</p></div>,
  notFoundComponent: () => <div className="mx-auto max-w-3xl px-4 py-20 text-center"><h1 className="text-2xl font-semibold">This post isn't available</h1><p className="mt-2 text-muted-foreground">It may still be waiting for review, or it was taken down.</p><Link to="/board" className="mt-4 inline-block font-semibold text-primary">Back to the board</Link></div>,
});

const REACTIONS = [["helpful", "Helpful"], ["thanks", "Thanks"], ["same_here", "Same here"]] as const;

type Reply = { id: string; parent_reply_id: string | null; depth: number; author: string; created_at: string; text: string; status: string };

function PostPage() {
  const { postId } = Route.useParams();
  const { data } = useSuspenseQuery(postQuery(postId));
  const { session } = useAuth();
  const qc = useQueryClient();
  const [counts, setCounts] = useState<Record<string, number>>((data.post.reaction_counts ?? {}) as Record<string, number>);
  const p = data.post;
  const visible = data.replies.filter((r) => r.status === "visible" || r.status === "removed") as Reply[];
  const top = visible.filter((r) => !r.parent_reply_id);
  const childrenOf = (id: string) => visible.filter((r) => r.parent_reply_id === id);

  const react = useMutation({
    mutationFn: async (kind: string) => {
      const { data: c, error } = await supabase.rpc("react_to_post", { _post_id: p.id, _kind: kind });
      if (error) throw new Error(error.message);
      return c as Record<string, number>;
    },
    onSuccess: (c) => setCounts(c),
    onError: (e) => toast.error(e.message),
  });


  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Link to="/board" className="no-print inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Community discussions</Link>
      <article className="mt-5 rounded-3xl border border-border bg-card p-6 shadow-card sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-wider"><span className="text-accent-ink">{POST_KINDS[p.kind] ?? p.kind}</span><span className="text-muted-foreground"> · {data.neighbourhoodName ?? "Whole town"}</span></p>
        <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">{p.title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">Posted by {p.author} · {formatDateTime(p.created_at)}</p>
        <p className="mt-5 whitespace-pre-line text-lg leading-relaxed">{p.body}</p>
        <div className="mt-5"><ImageGallery paths={p.image_paths as string[] | null} alt={p.title} /></div>
        <div className="no-print mt-6 flex flex-wrap items-center gap-2">
          {REACTIONS.map(([k, label]) => (
            <Button key={k} size="sm" variant="outline" className="rounded-full" disabled={!session || react.isPending} onClick={() => react.mutate(k)} title={session ? undefined : "Sign in to react"}>
              {label} <span className="text-muted-foreground">{counts[k] ?? 0}</span>
            </Button>
          ))}
        </div>
        <div className="no-print mt-6 flex flex-wrap items-center gap-2 border-t border-border pt-5">
          <ShareDialog title={p.title} path={`/board/${p.id}`} />
          {session ? <ReportButton kind="post" id={p.id} /> : null}
        </div>
      </article>

      <section aria-labelledby="replies" className="mt-10">
        <h2 id="replies" className="text-2xl font-semibold">{visible.length} repl{visible.length === 1 ? "y" : "ies"}</h2>
        {session ? <ReplyForm postId={p.id} onDone={() => qc.invalidateQueries({ queryKey: ["post", p.id] })} /> : <p className="mt-3 text-sm text-muted-foreground"><Link to="/login" search={{ next: `/board/${p.id}` }} className="font-semibold text-primary">Sign in</Link> to reply.</p>}
        <ul className="mt-6 space-y-4">
          {top.map((r) => (
            <li key={r.id}>
              <ReplyItem r={r} postId={p.id} canReply={!!session} />
              {childrenOf(r.id).length ? (
                <ul className="ml-6 mt-3 space-y-3 border-l-2 border-border pl-4">
                  {childrenOf(r.id).map((c) => <li key={c.id}><ReplyItem r={c} postId={p.id} canReply={false} /></li>)}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function ReplyItem({ r, postId, canReply }: { r: Reply; postId: string; canReply: boolean }) {
  const [open, setOpen] = useState(false);
  const qc = useQueryClient();
  const removed = r.status === "removed";
  return (
    <div className={cn("rounded-2xl p-4", removed ? "bg-muted text-muted-foreground" : "bg-secondary/60")}>
      <p className="text-xs font-semibold text-muted-foreground">{r.author} · {formatDateTime(r.created_at)}</p>
      <p className={cn("mt-1 text-sm", removed && "italic")}>{r.text}</p>
      {!removed ? (
        <div className="no-print mt-2 flex gap-1">
          {canReply ? <Button size="sm" variant="ghost" onClick={() => setOpen((v) => !v)}>Reply</Button> : null}
          <ReportButton kind="reply" id={r.id} />
        </div>
      ) : null}
      {open ? <ReplyForm postId={postId} parentId={r.id} onDone={() => { setOpen(false); void qc.invalidateQueries({ queryKey: ["post", postId] }); }} /> : null}
    </div>
  );
}

function ReplyForm({ postId, parentId, onDone }: { postId: string; parentId?: string; onDone: () => void }) {
  const [text, setText] = useState("");
  const m = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("submit_reply", { _post_id: postId, _parent_reply_id: parentId ?? null, _text: text } as never);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => { setText(""); toast.success("Reply sent. It appears once a moderator has read it."); onDone(); },
    onError: (e) => toast.error(e.message),
  });
  return (
    <form className="mt-3 grid gap-2" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
      <label htmlFor={`reply-${parentId ?? "top"}`} className="sr-only">Your reply</label>
      <Textarea id={`reply-${parentId ?? "top"}`} rows={3} maxLength={1000} required value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a reply" />
      <Button type="submit" size="sm" disabled={m.isPending} className="justify-self-start">Send reply</Button>
    </form>
  );
}

function ReportButton({ kind, id }: { kind: "post" | "reply"; id: string }) {
  const { session } = useAuth();
  const m = useMutation({
    mutationFn: async (reason: string) => {
      const { error } = await supabase.rpc("report_content", { _target_kind: kind, _target_id: id, _reason: reason });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => toast.success("Reported. A moderator will look at it."),
    onError: (e) => toast.error(e.message),
  });
  if (!session) return null;
  return (
    <select aria-label={`Report this ${kind}`} defaultValue="" disabled={m.isPending} onChange={(e) => { if (e.target.value) m.mutate(e.target.value); e.target.value = ""; }}
      className="h-8 rounded-md bg-transparent px-2 text-xs text-muted-foreground hover:bg-secondary">
      <option value="" disabled>⚑ Report</option>
      <option value="personal_info">Shares personal info</option>
      <option value="harassment">Harassment</option>
      <option value="spam">Spam</option>
      <option value="misinformation">Misinformation</option>
      <option value="other">Something else</option>
    </select>
  );
}
