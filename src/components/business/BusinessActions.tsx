import { useState } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Pencil, Flag, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { DAY_KEYS, DAY_LABELS, type BusinessData, type Interval } from "@/lib/types";
import { ReportListing } from "./ReportListing";
import { formatHoursInput, parseHoursInput } from "@/lib/hours-input";

type Mode = null | "edit" | "claim" | "flag";

export function BusinessActions({ business, claimStatus }: { business: BusinessData; claimStatus: string }) {
  const { session, me } = useAuth();
  const [mode, setMode] = useState<Mode>(null);
  const isOwner = !!me?.ownedBusinessIds.includes(business.id);

  if (!session) {
    return (
      <div className="rounded-2xl border border-dashed border-border p-5 text-sm">
        <p className="font-semibold">Is this your business, or is something wrong?</p>
        <p className="mt-1 text-muted-foreground">Sign in to claim this page, suggest an edit or flag a mistake.</p>
        <Button asChild size="sm" className="mt-3"><Link to="/login" search={{ next: `/business/${business.id}` }}>Sign in</Link></Button>
      </div>
    );
  }
  return (
    <div className="space-y-3 rounded-2xl border border-border bg-card p-5">
      {isOwner ? (
        <>
          <p className="text-sm"><span className="font-semibold text-primary">You're the verified owner.</span> Your edits go live right away.</p>
          <Button onClick={() => setMode("edit")} className="w-full"><Pencil /> Edit this business</Button>
        </>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">Edits from anyone other than the verified owner are checked by a site admin first.</p>
          <div className="grid gap-2">
            {claimStatus !== "verified" ? <Button onClick={() => setMode("claim")}><KeyRound /> Claim this business</Button> : null}
            <Button variant="outline" onClick={() => setMode("edit")}><Pencil /> Suggest an edit</Button>
            <Button variant="ghost" onClick={() => setMode("flag")}><Flag /> Report a mistake</Button>
            <ReportListing businessId={business.id} name={business.name} />
          </div>
        </>
      )}
      <EditDialog open={mode === "edit"} onClose={() => setMode(null)} business={business} isOwner={isOwner} />
      <TextDialog open={mode === "claim"} onClose={() => setMode(null)} businessId={business.id} kind="claim" />
      <TextDialog open={mode === "flag"} onClose={() => setMode(null)} businessId={business.id} kind="flag" />
    </div>
  );
}

function TextDialog({ open, onClose, businessId, kind }: { open: boolean; onClose: () => void; businessId: string; kind: "claim" | "flag" }) {
  const [text, setText] = useState("");
  const m = useMutation({
    mutationFn: async () => {
      const { error } = kind === "claim"
        ? await supabase.rpc("submit_claim", { _business_id: businessId, _details: text })
        : await supabase.rpc("submit_correction", { _business_id: businessId, _details: text });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => { toast.success(kind === "claim" ? "Claim sent. An admin will verify it." : "Thanks. An admin will check it."); setText(""); onClose(); },
    onError: (e) => toast.error(e.message),
  });
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{kind === "claim" ? "Claim this business" : "Report a mistake"}</DialogTitle>
          <DialogDescription>{kind === "claim" ? "Verification happens offline: tell the admin how they can confirm you run this business, for example by calling the number on the listing." : "Tell us what's wrong. An admin checks every report."}</DialogDescription>
        </DialogHeader>
        <Label htmlFor={`${kind}-text`} className="sr-only">Details</Label>
        <Textarea id={`${kind}-text`} value={text} onChange={(e) => setText(e.target.value)} rows={4} maxLength={1000} />
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={() => m.mutate()} disabled={m.isPending}>{m.isPending ? "Sending…" : "Send"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const FIELDS = [
  { key: "description", label: "Description", long: true },
  { key: "phone", label: "Phone" },
  { key: "website", label: "Website" },
  { key: "booking_url", label: "Booking link" },
  { key: "hours_note", label: "Hours note" },
  { key: "owner_content.text", label: "A note from the owner", long: true },
] as const;

function initial(b: BusinessData) {
  const v: Record<string, string> = {
    description: b.description ?? "", phone: b.phone ?? "", website: b.website ?? "", booking_url: b.booking_url ?? "",
    hours_note: b.hours_note ?? "", "owner_content.text": b.owner_content?.text ?? "",
  };
  for (const d of DAY_KEYS) v[`hours.${d}`] = formatHoursInput(b.hours?.[d]);
  return v;
}

function EditDialog({ open, onClose, business, isOwner }: { open: boolean; onClose: () => void; business: BusinessData; isOwner: boolean }) {
  const start = initial(business);
  const [values, setValues] = useState(start);
  const [note, setNote] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const qc = useQueryClient();
  const router = useRouter();
  const m = useMutation({
    mutationFn: async () => {
      const changes: Record<string, string | null | Interval[]> = {};
      for (const [k, v] of Object.entries(values)) {
        if (v === start[k]) continue;
        if (k.startsWith("hours.")) {
          const parsed = parseHoursInput(v);
          if (parsed === "invalid") throw new Error(`${DAY_LABELS[k.slice(6) as keyof typeof DAY_LABELS]}: use a format like 09:00-17:00, or "closed"`);
          changes[k] = parsed;
        } else changes[k] = v.trim() === "" ? null : v.trim();
      }
      if (Object.keys(changes).length === 0) throw new Error("Nothing has changed yet");
      const { data, error } = await supabase.rpc("submit_business_edit", { _business_id: business.id, _changes: changes, _note: note });
      if (error) throw new Error(error.message);
      return data as { status: string };
    },
    onSuccess: async (r) => {
      if (r.status === "live") toast.success("Saved. Your changes are live."); else toast.success("Thanks. Your suggestion is waiting for an admin.");
      await qc.invalidateQueries({ queryKey: ["business", business.id] });
      await qc.invalidateQueries({ queryKey: ["businesses"] });
      await router.invalidate();
      onClose();
    },
    onError: (e) => setErr(e.message),
  });
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); else { setValues(initial(business)); setErr(null); } }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isOwner ? `Edit ${business.name}` : `Suggest an edit to ${business.name}`}</DialogTitle>
          <DialogDescription>{isOwner ? "Changes publish immediately and are labelled as coming from the verified owner, with today's date." : "An admin reviews suggestions before anything changes."}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          {FIELDS.map((f) => (
            <div key={f.key} className="grid gap-1.5">
              <Label htmlFor={`f-${f.key}`}>{f.label}</Label>
              {"long" in f ? (
                <Textarea id={`f-${f.key}`} rows={3} maxLength={1500} value={values[f.key] ?? ""} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} />
              ) : (
                <Input id={`f-${f.key}`} maxLength={300} value={values[f.key] ?? ""} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} />
              )}
            </div>
          ))}
          <fieldset className="grid gap-2 rounded-xl border border-border p-4">
            <legend className="px-1 text-sm font-semibold">Weekly hours</legend>
            <p className="text-xs text-muted-foreground">Like 09:00-17:00, two ranges as 11:00-14:00, 17:00-21:00, or "closed". Leave blank if unknown.</p>
            {DAY_KEYS.map((d) => (
              <div key={d} className="grid grid-cols-[6rem_minmax(0,1fr)] items-center gap-2">
                <Label htmlFor={`h-${d}`}>{DAY_LABELS[d]}</Label>
                <Input id={`h-${d}`} value={values[`hours.${d}`] ?? ""} onChange={(e) => setValues({ ...values, [`hours.${d}`]: e.target.value })} />
              </div>
            ))}
          </fieldset>
          {!isOwner ? (
            <div className="grid gap-1.5">
              <Label htmlFor="edit-note">How do you know? (optional)</Label>
              <Input id="edit-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
            </div>
          ) : null}
          {err ? <p role="alert" className="text-sm font-medium text-destructive">{err}</p> : null}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={() => { setErr(null); m.mutate(); }} disabled={m.isPending}>{m.isPending ? "Saving…" : isOwner ? "Publish changes" : "Send for review"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
