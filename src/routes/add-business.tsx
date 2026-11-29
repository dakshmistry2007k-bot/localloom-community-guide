import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type ReactNode } from "react";
import { Store, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { ImageUploader } from "@/components/media/ImageUploader";
import { assessApplication } from "@/lib/applications.functions";
import { OWNERSHIP_LABELS } from "@/lib/eligibility";
import { pageTitle } from "@/config/brand";

export const Route = createFileRoute("/add-business")({
  head: () => ({
    meta: [
      { title: pageTitle("Add your business") },
      { name: "description", content: "Own a small local business? Apply to be listed in the directory for free." },
      { property: "og:title", content: pageTitle("Add your business") },
      { property: "og:description", content: "Own a small local business? Apply to be listed for free." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AddBusiness,
});

const empty = { name: "", category_id: "", description: "", address: "", service_area: "", neighbourhood_id: "", email: "", phone: "", website: "", social: "",
  owner_name: "", ownership_structure: "", employee_count: "", locally_owned: "", affiliation: "", registration_info: "" };

function AddBusiness() {
  const { session, ready } = useAuth();
  const navigate = useNavigate();
  const [f, setF] = useState(empty);
  const [images, setImages] = useState<string[]>([]);
  const [agreed, setAgreed] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const assess = useServerFn(assessApplication);
  const lists = useQuery({
    queryKey: ["cats-hoods"],
    queryFn: async () => {
      const [c, n] = await Promise.all([supabase.from("categories").select("id,name").order("name"), supabase.from("neighbourhoods").select("id,name").order("name")]);
      return { cats: c.data ?? [], hoods: n.data ?? [] };
    },
  });
  const set = (k: keyof typeof empty) => (e: { target: { value: string } }) => setF((v) => ({ ...v, [k]: e.target.value }));
  const m = useMutation({
    mutationFn: async () => {
      const { data: id, error } = await supabase.rpc("submit_business_application", { _p: {
        ...f, employee_count: Number(f.employee_count), locally_owned: f.locally_owned === "yes", image_paths: images, agreed,
      } });
      if (error) throw new Error(error.message);
      try { await assess({ data: { id: id as string } }); } catch { /* stays in the queue; tracking page shows status */ }
      return id as string;
    },
    onSuccess: () => navigate({ to: "/applications" }),
    onError: (e) => setErr(e.message),
  });

  if (!ready) return null;
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-ink">For business owners</p>
      <h1 className="mt-2 text-4xl font-semibold">Add your business</h1>
      <p className="mt-3 text-lg text-muted-foreground">Listing is free for genuine small, local businesses: family shops, independent trades, home-based services, local farms and makers. You don't need a storefront or a website.</p>
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <Step icon={<Store className="size-4" />} title="1. Tell us about it">About 5 minutes.</Step>
        <Step icon={<Sparkles className="size-4" />} title="2. Eligibility check">An AI checks it against our small-business policy and explains why.</Step>
        <Step icon={<ShieldCheck className="size-4" />} title="3. Admin approval">A person verifies you own it, then it's published.</Step>
      </div>
      <details className="mt-6 rounded-2xl border border-border bg-card p-5 text-sm">
        <summary className="cursor-pointer font-semibold">Who can be listed?</summary>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-muted-foreground">
          <li>Independently or locally owned (sole proprietors, partnerships, family businesses, local corporations).</li>
          <li>Under 50 employees across the whole business qualifies; 50–499 gets a closer look; 500+ is normally not eligible.</li>
          <li>Based in, or genuinely serving, the town. Home-based and mobile businesses are welcome.</li>
          <li>Franchises are reviewed case by case. Corporate chain locations aren't eligible.</li>
          <li>Having no website or social media never counts against you.</li>
        </ul>
      </details>

      {!session ? (
        <div className="mt-8 rounded-2xl border border-dashed border-border p-6 text-center">
          <p className="font-semibold">Create a free account or sign in to apply.</p>
          <Button asChild className="mt-4"><Link to="/login" search={{ next: "/add-business" }}>Sign in or sign up</Link></Button>
        </div>
      ) : (
        <form className="mt-8 grid gap-8" onSubmit={(e) => {
          e.preventDefault();
          setErr(null);
          if (!f.address.trim() && !f.service_area.trim()) {
            setErr("Add a business address or describe the area your business serves.");
            return;
          }
          const employeeCount = Number(f.employee_count);
          if (!Number.isInteger(employeeCount) || employeeCount < 0) {
            setErr("Enter a whole number of employees. Enter 0 if you are self-employed.");
            return;
          }
          m.mutate();
        }}>
          <Section title="The business">
            <Field id="name" label="Business name" required><Input id="name" required maxLength={120} value={f.name} onChange={set("name")} /></Field>
            <Field id="cat" label="Category" required>
              <select id="cat" required value={f.category_id} onChange={set("category_id")} className="h-10 rounded-md border border-input bg-card px-3 text-sm">
                <option value="">Choose…</option>{(lists.data?.cats ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>
            <Field id="desc" label="Description of products or services" required><Textarea id="desc" required minLength={20} maxLength={2000} rows={4} value={f.description} onChange={set("description")} /></Field>
            <Field id="addr" label="Street address" hint="Leave blank if you have no storefront and fill in the service area.">
              <Input id="addr" maxLength={200} value={f.address} onChange={set("address")} /></Field>
            <Field id="area" label="Service area" hint="E.g. 'Fergie and surrounding townships'"><Input id="area" maxLength={200} value={f.service_area} onChange={set("service_area")} /></Field>
            <Field id="hood" label="Neighbourhood">
              <select id="hood" value={f.neighbourhood_id} onChange={set("neighbourhood_id")} className="h-10 rounded-md border border-input bg-card px-3 text-sm">
                <option value="">Whole town / not applicable</option>{(lists.data?.hoods ?? []).map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}
              </select>
            </Field>
          </Section>
          <Section title="Contact">
            <Field id="email" label="Business email" required><Input id="email" type="email" required maxLength={200} value={f.email} onChange={set("email")} /></Field>
            <Field id="phone" label="Business phone" required><Input id="phone" type="tel" required maxLength={40} value={f.phone} onChange={set("phone")} /></Field>
            <Field id="web" label="Website"><Input id="web" type="url" placeholder="https://" maxLength={300} value={f.website} onChange={set("website")} /></Field>
            <Field id="social" label="Social media links"><Input id="social" maxLength={500} value={f.social} onChange={set("social")} /></Field>
          </Section>
          <Section title="Ownership and size">
            <Field id="owner" label="Owner or authorized representative" required><Input id="owner" required maxLength={120} value={f.owner_name} onChange={set("owner_name")} /></Field>
            <Field id="own" label="Ownership structure" required>
              <select id="own" required value={f.ownership_structure} onChange={set("ownership_structure")} className="h-10 rounded-md border border-input bg-card px-3 text-sm">
                <option value="">Choose…</option>{Object.entries(OWNERSHIP_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </Field>
            <Field id="emp" label="Number of employees across the entire business" required hint="Count every location, not just this one. Enter 0 if self-employed.">
              <Input id="emp" type="number" min={0} max={1000000} step={1} required value={f.employee_count} onChange={set("employee_count")} /></Field>
            <Field id="local" label="Is the business locally owned?" required>
              <select id="local" required value={f.locally_owned} onChange={set("locally_owned")} className="h-10 rounded-md border border-input bg-card px-3 text-sm">
                <option value="">Choose…</option><option value="yes">Yes</option><option value="no">No</option>
              </select>
            </Field>
            <Field id="aff" label="Part of a franchise or chain?" required>
              <select id="aff" required value={f.affiliation} onChange={set("affiliation")} className="h-10 rounded-md border border-input bg-card px-3 text-sm">
                <option value="">Choose…</option><option value="none">No, independent</option><option value="franchise">Yes, a franchise</option><option value="chain">Yes, a corporate chain location</option>
              </select>
            </Field>
            <Field id="reg" label="Business registration details" hint="Where applicable. Sole proprietors may not have one."><Input id="reg" maxLength={500} value={f.registration_info} onChange={set("registration_info")} /></Field>
          </Section>
          <Section title="Logo and photos (optional)"><ImageUploader value={images} onChange={setImages} /></Section>
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" className="mt-1" required checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
            <span>I confirm this information is accurate and that I own or am authorized to represent this business.</span>
          </label>
          <p className="text-xs text-muted-foreground">Your contact and ownership details are only seen by you and site admins. Only approved listing information is ever published.</p>
          {err ? <p role="alert" className="text-sm font-medium text-destructive">{err}</p> : null}
          <Button type="submit" disabled={m.isPending} className="justify-self-start">{m.isPending ? "Submitting and checking eligibility…" : "Submit application"}</Button>
        </form>
      )}
    </div>
  );
}

function Step({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return <div className="rounded-2xl border border-border bg-card p-4"><p className="flex items-center gap-2 text-sm font-semibold text-primary">{icon}{title}</p><p className="mt-1 text-sm text-muted-foreground">{children}</p></div>;
}
function Section({ title, children }: { title: string; children: ReactNode }) {
  return <fieldset className="grid gap-4 rounded-2xl border border-border bg-card p-5"><legend className="px-1 text-lg font-semibold">{title}</legend>{children}</fieldset>;
}
function Field({ id, label, required, hint, children }: { id: string; label: string; required?: boolean; hint?: string; children: ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label} {required ? <span className="text-destructive">*</span> : <span className="font-normal text-muted-foreground">(optional)</span>}</Label>
      {children}
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
