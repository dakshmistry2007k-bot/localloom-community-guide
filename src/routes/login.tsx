import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { ShieldCheck, Store, Home as HomeIcon } from "lucide-react";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { startDemoSession } from "@/lib/demo.functions";
import { BRAND, pageTitle } from "@/config/brand";
import { BrandGlyph } from "@/components/site/BrandMark";

export const Route = createFileRoute("/login")({
  validateSearch: (raw: Record<string, unknown>): { next?: string | undefined } => (typeof raw["next"] === "string" ? { next: raw["next"].slice(0, 200) } : {}),
  head: () => ({
    meta: [
      { title: pageTitle("Sign in") },
      { name: "description", content: `Sign in to ${BRAND.name} to post to the community discussions, claim your business or flag a mistake.` },
      { property: "og:title", content: pageTitle("Sign in") },
      { property: "og:description", content: BRAND.shortDescription },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LoginPage,
});

function safeNext(next: string | undefined) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

const DEMOS = [
  { role: "admin", label: "Demo admin", hint: "Work the review queue", icon: ShieldCheck },
  { role: "resident", label: "Demo resident", hint: "Post, reply and claim", icon: HomeIcon },
  { role: "owner", label: "Demo business owner", hint: "Verified owner of Bannock Bakehouse", icon: Store },
] as const;

function LoginPage() {
  const { next } = Route.useSearch();
  const navigate = useNavigate();
  const demo = useServerFn(startDemoSession);
  const [busy, setBusy] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [sent, setSent] = useState(false);
  const go = () => navigate({ to: safeNext(next) });

  const runDemo = async (role: (typeof DEMOS)[number]["role"]) => {
    setBusy(role);
    try {
      const { tokenHash } = await demo({ data: { role } });
      const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "magiclink" });
      if (error) throw error;
      toast.success("Signed in");
      if (role === "admin") await navigate({ to: "/admin" });
      else if (role === "owner") await navigate({ to: "/business/$id", params: { id: "bannock-bakehouse" } });
      else await navigate({ to: "/board" });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Demo sign-in failed");
    } finally { setBusy(null); }
  };

  const signIn = async (e: FormEvent) => {
    e.preventDefault(); setBusy("password");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(null);
    if (error) toast.error(error.message); else void go();
  };
  const signUp = async (e: FormEvent) => {
    e.preventDefault(); setBusy("signup");
    const { error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin, data: { display_name: name } } });
    setBusy(null);
    if (error) toast.error(error.message); else setSent(true);
  };
  const oauth = async (provider: "google" | "lovable") => {
    const r = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
    if (r.error) { toast.error(r.error.message); return; }
    if (r.redirected) return;
    void go();
  };

  return (
    <div className="mx-auto grid max-w-5xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2">
      <section aria-labelledby="demo-title" className="rounded-3xl bg-hero p-8 text-primary-foreground">
        <BrandGlyph className="size-10" />
        <h1 id="demo-title" className="mt-6 text-3xl font-semibold">Welcome to {BRAND.name}</h1>
        <p className="mt-2 text-primary-foreground/80">{BRAND.slogan}</p>
        <p className="mt-8 text-sm font-semibold uppercase tracking-wider text-primary-foreground/70">One-click demo logins</p>
        <div className="mt-3 grid gap-3">
          {DEMOS.map((d) => (
            <button key={d.role} type="button" disabled={!!busy} onClick={() => runDemo(d.role)}
              className="flex items-center gap-3 rounded-2xl bg-primary-foreground/10 p-4 text-left transition-colors hover:bg-primary-foreground/20 disabled:opacity-60">
              <d.icon className="size-5 shrink-0 text-accent" aria-hidden="true" />
              <span className="min-w-0"><span className="block font-semibold">{busy === d.role ? "Signing in…" : d.label}</span><span className="block text-sm text-primary-foreground/70">{d.hint}</span></span>
            </button>
          ))}
        </div>
        <p className="mt-6 text-xs text-primary-foreground/60">Demo accounts get exactly the permissions stored for them in the database. Nobody can give themselves admin rights.</p>
      </section>

      <section aria-label="Your account" className="self-center">
        <div className="grid gap-2">
          <Button type="button" variant="outline" onClick={() => oauth("google")} className="h-11">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[18px]"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
            Continue with Google
          </Button>
          <Button type="button" variant="outline" onClick={() => oauth("lovable")} className="h-11"><LovableMark className="size-[18px]" /> Continue with Lovable</Button>
        </div>
        <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />or with email<span className="h-px flex-1 bg-border" /></div>
        <Tabs defaultValue="signin">
          <TabsList className="grid w-full grid-cols-2"><TabsTrigger value="signin">Sign in</TabsTrigger><TabsTrigger value="signup">Create account</TabsTrigger></TabsList>
          <TabsContent value="signin">
            <form onSubmit={signIn} className="mt-4 grid gap-3">
              <div className="grid gap-1.5"><Label htmlFor="si-email">Email</Label><Input id="si-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
              <div className="grid gap-1.5"><Label htmlFor="si-pass">Password</Label><Input id="si-pass" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></div>
              <Button type="submit" disabled={busy === "password"}>Sign in</Button>
            </form>
          </TabsContent>
          <TabsContent value="signup">
            {sent ? <p className="mt-4 rounded-xl bg-success-soft p-4 text-sm">Check your email to confirm your account, then come back and sign in.</p> : (
              <form onSubmit={signUp} className="mt-4 grid gap-3">
                <div className="grid gap-1.5"><Label htmlFor="su-name">Username</Label><Input id="su-name" required minLength={2} maxLength={60} autoComplete="username" value={name} onChange={(e) => setName(e.target.value)} /></div>
                <div className="grid gap-1.5"><Label htmlFor="su-email">Email</Label><Input id="su-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
                <div className="grid gap-1.5"><Label htmlFor="su-pass">Password</Label><Input id="su-pass" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} /></div>
                <Button type="submit" disabled={busy === "signup"}>Create account</Button>
              </form>
            )}
          </TabsContent>
        </Tabs>
      </section>
    </div>
  );
}
