import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { Flag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";

const REASONS = [
  ["not_small_business", "Not a small or independent business (e.g. a big chain)"],
  ["not_local", "Not connected to this town"],
  ["closed", "Permanently closed"],
  ["fake", "Fake or misleading listing"],
  ["duplicate", "Duplicate listing"],
  ["other", "Something else"],
] as const;

export function ReportListing({ businessId, name }: { businessId: string; name: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string>("not_small_business");
  const m = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("report_content", { _target_kind: "business", _target_id: businessId, _reason: reason });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => { toast.success("Thanks. Reports are grouped and checked by an admin."); setOpen(false); },
    onError: (e) => toast.error(e.message),
  });
  return (
    <>
      <Button variant="ghost" onClick={() => setOpen(true)}><Flag /> Report this listing</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Report {name}</DialogTitle>
            <DialogDescription>Locally lists genuine small, local businesses. When several people report a listing, an admin checks whether it belongs here.</DialogDescription>
          </DialogHeader>
          <fieldset className="grid gap-2">
            <legend className="sr-only">Reason</legend>
            {REASONS.map(([k, label]) => (
              <label key={k} className="flex items-center gap-2 rounded-lg border border-border p-3 text-sm has-[:checked]:border-primary">
                <input type="radio" name="report-reason" value={k} checked={reason === k} onChange={() => setReason(k)} /> {label}
              </label>
            ))}
          </fieldset>
          <DialogFooter><Button onClick={() => m.mutate()} disabled={m.isPending}>{m.isPending ? "Sending…" : "Send report"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
