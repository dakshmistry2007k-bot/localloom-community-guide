import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { assessApplication } from "@/lib/applications.functions";
import { APPLICATION_STATUS } from "@/lib/eligibility";
import { formatDateTime } from "@/lib/format";
import { pageTitle } from "@/config/brand";

export const Route = createFileRoute("/applications")({
  head: () => ({ meta: [{ title: pageTitle("My business applications") }, { name: "robots", content: "noindex" }] }),
  component: Applications,
});

type App = { id: string; name: string; status: string; created_at: string; info_request: string | null; admin_reason: string | null;
  ai_assessment: unknown; published_business_id: string | null };

function Applications() {
  const { session, ready, me } = useAuth();
  const q = useQuery({
    queryKey: ["my-applications", me?.profileId],
    enabled: !!me?.profileId,
    refetchInterval: (query) => (query.state.data as App[] | undefined)?.some((a) => a.status === "ai_assessment") ? 4000 : false,
    queryFn: async () => {
      const { data, error } = await supabase.from("business_applications")
        .select("id,name,status,created_at,info_request,admin_reason,ai_assessment,published_business_id")
        .eq("applicant_id", me!.profileId!).order("created_at", { ascending: false });
      if (error) throw new Error(error.message);
      return data as App[];
    },
  });
  if (!ready) return null;
  if (!session) return <div className="mx-auto max-w-xl px-4 py-20 text-center"><h1 className="text-3xl font-semibold">Sign in to track your applications</h1><Button asChild className="mt-6"><Link to="/login" search={{ next: "/applications" }}>Sign in</Link></Button></div>;
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-4xl font-semibold">My business applications</h1>
      <p className="mt-2 text-muted-foreground">Track each application from submission to publication.</p>
      {q.isLoading ? <p className="mt-8 text-muted-foreground">Loading…</p> : !q.data?.length ? (
        <p className="mt-8 text-muted-foreground">No applications yet. <Link to="/add-business" className="font-semibold text-primary">Add your business</Link></p>
      ) : <ul className="mt-8 grid gap-4">{q.data.map((a) => <AppCard key={a.id} a={a} />)}</ul>}
    </div>
  );
}

function AppCard({ a }: { a: App }) {
  const qc = useQueryClient();
  const [msg, setMsg] = useState("");
  const assess = useServerFn(assessApplication);
  const reply = useMutation({
    mutationFn: async () => { const { error } = await supabase.rpc("respond_to_application", { _id: a.id, _message: msg }); if (error) throw new Error(error.message); },
    onSuccess: () => { toast.success("Sent. An admin will review it."); setMsg(""); void qc.invalidateQueries({ queryKey: ["my-applications"] }); },
    onError: (e) => toast.error(e.message),
  });
  const retry = useMutation({
    mutationFn: () => assess({ data: { id: a.id } }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["my-applications"] }),
    onError: (e) => toast.error(e.message),
  });
  const explanation = (a.ai_assessment as { explanation?: string } | null)?.explanation;
  return (
    <li className="rounded-2xl border border-border bg-card p-5">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <p className="min-w-0 truncate text-lg font-semibold">{a.name}</p>
        <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold">{APPLICATION_STATUS[a.status] ?? a.status}</span>
      </div>
      <p className="text-xs text-muted-foreground">Submitted {formatDateTime(a.created_at)}</p>
      {a.status === "ai_assessment" ? (
        <div className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">Checking eligibility… <Button size="sm" variant="ghost" onClick={() => retry.mutate()} disabled={retry.isPending}>Check now</Button></div>
      ) : null}
      {explanation && a.status !== "approved" ? <p className="mt-3 text-sm"><span className="font-semibold">Eligibility check: </span>{explanation}</p> : null}
      {a.status === "pending_owner_verification" ? <p className="mt-2 text-sm text-muted-foreground">Looks eligible. An admin will now confirm you own or represent the business before publishing.</p> : null}
      {a.info_request && a.status === "needs_info" ? <p className="mt-3 rounded-lg bg-secondary p-3 text-sm"><span className="font-semibold">Admin asks: </span>{a.info_request}</p> : null}
      {a.admin_reason && a.status === "rejected" ? <p className="mt-3 text-sm"><span className="font-semibold">Reason: </span>{a.admin_reason}</p> : null}
      {a.status === "approved" && a.published_business_id ? <Button asChild size="sm" className="mt-3"><Link to="/business/$id" params={{ id: a.published_business_id }}>View your listing</Link></Button> : null}
      {a.status === "needs_info" || a.status === "ai_ineligible" ? (
        <form className="mt-4 grid gap-2" onSubmit={(e) => { e.preventDefault(); reply.mutate(); }}>
          <Textarea aria-label={a.status === "needs_info" ? "Your reply" : "Why should we reconsider?"} placeholder={a.status === "needs_info" ? "Your reply to the admin" : "Explain why your business qualifies; a person will review it."}
            value={msg} onChange={(e) => setMsg(e.target.value)} minLength={3} maxLength={2000} required rows={3} />
          <Button type="submit" size="sm" className="justify-self-start" disabled={reply.isPending}>{a.status === "needs_info" ? "Send reply" : "Request manual review"}</Button>
        </form>
      ) : null}
    </li>
  );
}
