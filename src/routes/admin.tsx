import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { CRITERIA_LABELS, type AiAssessment } from "@/lib/eligibility";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { formatDateTime, POST_KINDS } from "@/lib/format";
import { pageTitle } from "@/config/brand";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: pageTitle("Review queue") },
      { name: "description", content: "Admin review queue." },
      { property: "og:title", content: pageTitle("Review queue") },
      { property: "og:description", content: "Admin review queue." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

const KIND_LABEL: Record<string, string> = {
  claim: "Business claim", edit: "Suggested edit", correction_flag: "Mistake report", removal_request: "Removal request",
  reported_reply: "Reported reply", reported_post: "Reported post", event: "Event", creator_work: "Creator work",
};

function useQueue(enabled: boolean) {
  return useQuery({
    queryKey: ["admin-queue"],
    enabled,
    queryFn: async () => {
      const [posts, replies, items, applications, audit] = await Promise.all([
        supabase.from("board_posts").select("id,author_id,kind,title,body,created_at,hold_reason").eq("status", "pending").order("created_at"),
        supabase.from("replies").select("id,post_id,author_id,text,created_at").eq("status", "hidden_pending_review").order("created_at"),
        supabase.from("review_items").select("id,kind,business_id,target_kind,target_id,submitted_by,submitted_at,status,details,proposed,decision_reason,decided_at,reviewed_by").order("submitted_at", { ascending: true }),
        supabase.from("business_applications").select("id,applicant_id,status,name,category_id,description,address,service_area,email,phone,website,social,owner_name,ownership_structure,employee_count,locally_owned,affiliation,registration_info,ai_classification,ai_assessment,rule_flags,info_request,applicant_response,admin_reason,created_at").not("status", "in", "(approved,rejected)").order("created_at", { ascending: true }),
        supabase.from("moderation_audit").select("id,subject_kind,subject_id,action,actor_id,reason,created_at").order("created_at", { ascending: false }).limit(60),
      ]);
      const err = posts.error ?? replies.error ?? items.error ?? applications.error ?? audit.error;
      if (err) throw new Error(err.message);
      const ids = new Set<string>();
      for (const r of [...(posts.data ?? []), ...(replies.data ?? [])]) ids.add(r.author_id);
      for (const r of items.data ?? []) if (r.submitted_by) ids.add(r.submitted_by);
      for (const r of applications.data ?? []) if (r.applicant_id) ids.add(r.applicant_id);
      for (const r of audit.data ?? []) if (r.actor_id) ids.add(r.actor_id);
      const names = ids.size ? (await supabase.from("profiles").select("id,display_name").in("id", [...ids])).data ?? [] : [];
      const replyTexts = (items.data ?? []).filter((i) => i.target_kind === "reply" && i.target_id).map((i) => i.target_id!) ;
      const targets = replyTexts.length ? (await supabase.from("replies").select("id,text,status").in("id", replyTexts)).data ?? [] : [];
      return {
        posts: posts.data ?? [], replies: replies.data ?? [], items: items.data ?? [], applications: applications.data ?? [], audit: audit.data ?? [],
        name: (id: string | null) => names.find((n) => n.id === id)?.display_name ?? id ?? "Unknown",
        replyText: (id: string | null) => targets.find((t) => t.id === id),
      };
    },
  });
}

function AdminPage() {
  const { session, ready, isAdmin, me } = useAuth();
  const q = useQueue(isAdmin);
  if (!ready || (session && !me)) return <p className="mx-auto max-w-5xl px-4 py-20 text-muted-foreground">Loading…</p>;
  if (!session || !isAdmin) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-3xl font-semibold">Admins only</h1>
        <p className="mt-2 text-muted-foreground">The review queue is only open to site admins. The database refuses these actions to everyone else.</p>
        {!session ? <Button asChild className="mt-6"><Link to="/login" search={{ next: "/admin" }}>Sign in</Link></Button> : null}
      </div>
    );
  }
  const d = q.data;
  const pendingItems = d?.items.filter((i) => i.status === "pending") ?? [];
  const decided = d?.items.filter((i) => i.status !== "pending").reverse() ?? [];
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-ink">Admin</p>
      <h1 className="mt-2 text-4xl font-semibold">Review queue</h1>
      <p className="mt-2 text-muted-foreground">Review new business applications alongside community posts, replies, claims and suggested edits. Only a verified owner's edits to their own business skip review.</p>
      {q.isLoading ? <p className="mt-8 text-muted-foreground">Loading queue…</p> : q.error ? <p className="mt-8 text-destructive">{(q.error as Error).message}</p> : d ? (
        <Tabs defaultValue="applications" className="mt-8">
          <TabsList className="flex h-auto flex-wrap">
            <TabsTrigger value="applications">Business applications ({d.applications.length})</TabsTrigger>
            <TabsTrigger value="posts">Board posts ({d.posts.length})</TabsTrigger>
            <TabsTrigger value="replies">Replies ({d.replies.length})</TabsTrigger>
            <TabsTrigger value="items">Claims, edits & reports ({pendingItems.length})</TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
          </TabsList>
          <TabsContent value="applications" className="mt-6 space-y-4">
            {d.applications.length === 0 ? <Empty /> : d.applications.map((a) => (
              <ApplicationCard key={a.id} application={a} applicant={d.name(a.applicant_id)} />
            ))}
          </TabsContent>
          <TabsContent value="posts" className="mt-6 space-y-4">
            {d.posts.length === 0 ? <Empty /> : d.posts.map((p) => (
              <Card key={p.id} meta={`${POST_KINDS[p.kind] ?? p.kind} · ${d.name(p.author_id)} · ${formatDateTime(p.created_at)}`} title={p.title} body={p.body} note={p.hold_reason ? `Held: ${p.hold_reason}` : undefined}>
                <Decide fn="post" id={p.id} />
              </Card>
            ))}
          </TabsContent>
          <TabsContent value="replies" className="mt-6 space-y-4">
            {d.replies.length === 0 ? <Empty /> : d.replies.map((r) => (
              <Card key={r.id} meta={`${d.name(r.author_id)} · ${formatDateTime(r.created_at)}`} title={<Link to="/board/$postId" params={{ postId: r.post_id }} className="text-primary hover:underline">On post {r.post_id}</Link>} body={r.text}>
                <Decide fn="reply" id={r.id} />
              </Card>
            ))}
          </TabsContent>
          <TabsContent value="items" className="mt-6 space-y-4">
            {pendingItems.length === 0 ? <Empty /> : pendingItems.map((i) => (
              <Card key={i.id} meta={`${KIND_LABEL[i.kind] ?? i.kind} · ${d.name(i.submitted_by)} · ${formatDateTime(i.submitted_at)}`}
                title={i.business_id ? <Link to="/business/$id" params={{ id: i.business_id }} className="text-primary hover:underline">{i.business_id}</Link> : i.target_id ?? i.id}
                body={i.details ?? ""}
                note={i.proposed ? `Proposed: ${Object.entries(i.proposed as Record<string, unknown>).map(([k, v]) => `${k} → ${JSON.stringify(v)}`).join("; ")}` : i.target_kind === "reply" ? `Reply: "${d.replyText(i.target_id)?.text ?? ""}"` : undefined}>
                <Decide fn="item" id={i.id} approveLabel={i.kind === "claim" ? "Verify owner" : i.kind === "edit" ? "Apply edit" : i.kind.startsWith("reported") ? "Remove content" : "Resolve"} />
              </Card>
            ))}
          </TabsContent>
          <TabsContent value="history" className="mt-6">
            <ul className="divide-y divide-border rounded-2xl border border-border bg-card text-sm">
              {d.audit.map((a) => (
                <li key={a.id} className="grid gap-1 p-4 sm:grid-cols-[10rem_minmax(0,1fr)]">
                  <span className="text-muted-foreground">{formatDateTime(a.created_at)}</span>
                  <span><span className="font-semibold">{d.name(a.actor_id)}</span> {a.action.replace(/_/g, " ")} {a.subject_kind} <span className="font-mono text-xs">{a.subject_id}</span>{a.reason ? ` · "${a.reason}"` : ""}</span>
                </li>
              ))}
              {decided.slice(0, 30).map((i) => (
                <li key={i.id} className="grid gap-1 p-4 sm:grid-cols-[10rem_minmax(0,1fr)]">
                  <span className="text-muted-foreground">{i.decided_at ? formatDateTime(i.decided_at) : "Seed record"}</span>
                  <span>{KIND_LABEL[i.kind] ?? i.kind} <span className="font-mono text-xs">{i.id}</span> {i.status}{i.reviewed_by ? ` by ${d.name(i.reviewed_by)}` : ""}{i.decision_reason ? ` · "${i.decision_reason}"` : ""}</span>
                </li>
              ))}
            </ul>
          </TabsContent>
        </Tabs>
      ) : null}
    </div>
  );
}


type BusinessApplication = {
  id: string; applicant_id: string; status: string; name: string; category_id: string | null; description: string;
  address: string | null; service_area: string | null; email: string; phone: string; website: string | null; social: string | null;
  owner_name: string; ownership_structure: string; employee_count: number; locally_owned: boolean; affiliation: string;
  registration_info: string | null; ai_classification: string | null; ai_assessment: unknown; rule_flags: unknown;
  info_request: string | null; applicant_response: string | null; admin_reason: string | null; created_at: string;
};

function ApplicationCard({ application: a, applicant }: { application: BusinessApplication; applicant: string }) {
  const assessment = a.ai_assessment as AiAssessment | null;
  const qc = useQueryClient();
  const [reason, setReason] = useState("");
  const mutation = useMutation({
    mutationFn: async (decision: "approve" | "reject" | "request_info") => {
      const { data, error } = await supabase.rpc("admin_decide_application", {
        _id: a.id, _decision: decision, _reason: reason.trim(),
      });
      if (error) throw new Error(error.message);
      return { decision, businessId: data as string };
    },
    onSuccess: ({ decision, businessId }) => {
      toast.success(decision === "approve" ? `Business approved and published (${businessId})` : decision === "reject" ? "Application rejected" : "Information requested");
      void qc.invalidateQueries({ queryKey: ["admin-queue"] });
    },
    onError: (e) => toast.error(e.message),
  });
  const needsReason = (decision: "approve" | "reject" | "request_info") => decision !== "approve" || (a.ai_classification !== "ELIGIBLE" && decision === "approve");
  const statusLabel = a.status.replace(/_/g, " ");
  const criterionTone = (result: string) => result === "pass" ? "text-success" : result === "fail" ? "text-destructive" : result === "concern" ? "text-warning" : "text-muted-foreground";

  return (
    <article className="rounded-2xl border border-border bg-card p-5 shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Submitted by {applicant} · {formatDateTime(a.created_at)}</p>
          <h3 className="mt-1 text-xl font-semibold">{a.name}</h3>
          <p className="mt-1 text-xs capitalize text-muted-foreground">{statusLabel} · AI: {a.ai_classification ?? "not assessed"}</p>
        </div>
        <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold">{a.employee_count} employees</span>
      </div>
      <p className="mt-3 whitespace-pre-line text-sm">{a.description}</p>
      <dl className="mt-4 grid gap-3 rounded-xl bg-secondary/60 p-4 text-sm sm:grid-cols-2">
        <div><dt className="text-xs text-muted-foreground">Owner / representative</dt><dd className="font-medium">{a.owner_name}</dd></div>
        <div><dt className="text-xs text-muted-foreground">Ownership</dt><dd className="font-medium">{a.ownership_structure.replace(/_/g, " ")}{a.locally_owned ? " · locally owned" : " · not locally owned"}</dd></div>
        <div><dt className="text-xs text-muted-foreground">Location / service area</dt><dd className="font-medium">{a.address || "No storefront"}{a.service_area ? ` · ${a.service_area}` : ""}</dd></div>
        <div><dt className="text-xs text-muted-foreground">Affiliation</dt><dd className="font-medium">{a.affiliation}</dd></div>
        <div><dt className="text-xs text-muted-foreground">Business contact</dt><dd className="font-medium">{a.email} · {a.phone}</dd></div>
        <div><dt className="text-xs text-muted-foreground">Website / social</dt><dd className="break-all font-medium">{a.website || "No website"}{a.social ? ` · ${a.social}` : ""}</dd></div>
      </dl>
      {assessment?.explanation ? <div className="mt-4 rounded-xl border border-border p-4"><p className="text-sm font-semibold">AI assessment</p><p className="mt-1 text-sm text-muted-foreground">{assessment.explanation}</p>
        {assessment.criteria ? <div className="mt-3 grid gap-2 sm:grid-cols-2">{Object.entries(assessment.criteria as AiAssessment["criteria"]).map(([key, value]) => <div key={key} className="flex items-start justify-between gap-2 text-xs"><span>{CRITERIA_LABELS[key as keyof typeof CRITERIA_LABELS]}</span><span className={`shrink-0 font-semibold capitalize ${criterionTone(value.result)}`}>{value.result}</span></div>)}</div> : null}
        {assessment.missing_information?.length ? <p className="mt-3 text-xs"><strong>Missing information:</strong> {assessment.missing_information.join(" · ")}</p> : null}
        {assessment.risk_flags?.length ? <p className="mt-2 text-xs text-warning"><strong>Risk flags:</strong> {assessment.risk_flags.join(" · ")}</p> : null}
        {assessment.recommended_next_action ? <p className="mt-2 text-xs text-muted-foreground">Suggested next step: {assessment.recommended_next_action}</p> : null}
      </div> : <p className="mt-3 rounded-lg bg-warning-soft p-3 text-sm">AI assessment unavailable or not recorded. Review this application manually.</p>}
      {Array.isArray(a.rule_flags) && a.rule_flags.length ? <p className="mt-3 text-xs text-warning">Policy flags: {(a.rule_flags as string[]).join(" · ")}</p> : null}
      {a.applicant_response ? <p className="mt-3 rounded-lg bg-secondary p-3 text-sm"><strong>Applicant response:</strong> {a.applicant_response}</p> : null}
      {a.info_request ? <p className="mt-2 text-xs text-muted-foreground">Previous information request: {a.info_request}</p> : null}
      {a.admin_reason ? <p className="mt-2 text-xs text-muted-foreground">Previous admin note: {a.admin_reason}</p> : null}
      <div className="mt-4 grid gap-2">
        <label className="text-xs font-semibold" htmlFor={`application-reason-${a.id}`}>Decision note / reason</label>
        <Textarea id={`application-reason-${a.id}`} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={1000} rows={2} placeholder="Required for rejection, requesting information, or overriding the AI recommendation" />
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => mutation.mutate("approve")} disabled={mutation.isPending || (needsReason("approve") && reason.trim().length < 3)}><Check /> Verify owner & publish</Button>
          <Button size="sm" variant="outline" onClick={() => mutation.mutate("request_info")} disabled={mutation.isPending || reason.trim().length < 3}>Request information</Button>
          <Button size="sm" variant="destructive" onClick={() => mutation.mutate("reject")} disabled={mutation.isPending || reason.trim().length < 3}><X /> Reject</Button>
        </div>
      </div>
    </article>
  );
}

function Empty() { return <p className="rounded-2xl border border-dashed border-border p-8 text-center text-muted-foreground">Nothing waiting. Nice.</p>; }

function Card({ meta, title, body, note, children }: { meta: string; title: ReactNode; body: string; note?: string | undefined; children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <p className="text-xs font-semibold text-muted-foreground">{meta}</p>
      <p className="mt-1 font-semibold">{title}</p>
      <p className="mt-2 whitespace-pre-line text-sm">{body}</p>
      {note ? <p className="mt-2 rounded-lg bg-secondary p-2 text-xs">{note}</p> : null}
      <div className="mt-4">{children}</div>
    </div>
  );
}

function Decide({ fn, id, approveLabel = "Approve" }: { fn: "post" | "reply" | "item"; id: string; approveLabel?: string }) {
  const [reason, setReason] = useState("");
  const qc = useQueryClient();
  const m = useMutation({
    mutationFn: async (decision: "approved" | "rejected") => {
      const args = { _decision: decision, _reason: reason };
      const { error } = fn === "post" ? await supabase.rpc("admin_moderate_post", { _post_id: id, ...args })
        : fn === "reply" ? await supabase.rpc("admin_moderate_reply", { _reply_id: id, ...args })
        : await supabase.rpc("admin_decide", { _item_id: id, ...args });
      if (error) throw new Error(error.message);
      return decision;
    },
    onSuccess: (d) => { toast.success(d === "approved" ? "Approved" : "Rejected"); void qc.invalidateQueries(); },
    onError: (e) => toast.error(e.message),
  });
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" onClick={() => m.mutate("approved")} disabled={m.isPending}><Check /> {approveLabel}</Button>
      <Input aria-label="Reason for rejecting" placeholder="Reason (required to reject)" value={reason} onChange={(e) => setReason(e.target.value)} className="h-8 max-w-xs" maxLength={300} />
      <Button size="sm" variant="outline" onClick={() => m.mutate("rejected")} disabled={m.isPending}><X /> Reject</Button>
    </div>
  );
}
