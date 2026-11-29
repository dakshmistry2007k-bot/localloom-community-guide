import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { ImageUploader } from "@/components/media/ImageUploader";
import { POST_KINDS } from "@/lib/format";
import { pageTitle } from "@/config/brand";

export const Route = createFileRoute("/board/new")({
  head: () => ({
    meta: [
      { title: pageTitle("New board post") },
      { name: "description", content: "Post to the community discussions. A moderator reads every post before it appears." },
      { property: "og:title", content: pageTitle("New board post") },
      { property: "og:description", content: "Post to the community discussions." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: NewPost,
});

function NewPost() {
  const { session, ready } = useAuth();
  const [kind, setKind] = useState("general");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [hood, setHood] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const hoods = useQuery({ queryKey: ["hoods"], queryFn: async () => (await supabase.from("neighbourhoods").select("id,name").order("name")).data ?? [] });
  const m = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("submit_post_with_images", { _kind: kind, _title: title, _body: body, _neighbourhood: hood, _images: images });
      if (error) throw new Error(error.message);
      return data as string;
    },
    onError: (e) => setErr(e.message),
  });

  if (!ready) return null;
  if (!session) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-3xl font-semibold">Sign in to post</h1>
        <p className="mt-2 text-muted-foreground">Anyone can read the board. Posting needs an account so moderators can keep it safe.</p>
        <Button asChild className="mt-6"><Link to="/login" search={{ next: "/board/new" }}>Sign in</Link></Button>
      </div>
    );
  }
  if (m.isSuccess) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-3xl font-semibold">Thanks, your post is waiting for review</h1>
        <p className="mt-2 text-muted-foreground">A moderator reads every post before it goes up. You can follow its status in your account.</p>
        <div className="mt-6 flex justify-center gap-2">
          <Button asChild><Link to="/account">See my posts</Link></Button>
          <Button asChild variant="outline"><Link to="/board">Back to the board</Link></Button>
        </div>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <h1 className="text-4xl font-semibold">New post</h1>
      <p className="mt-2 text-muted-foreground">Please don't share anyone's personal details, like a phone number or home address, without their permission.</p>
      <form className="mt-8 grid gap-5" onSubmit={(e) => { e.preventDefault(); setErr(null); m.mutate(); }}>
        <div className="grid gap-1.5">
          <Label htmlFor="kind">Type</Label>
          <select id="kind" value={kind} onChange={(e) => setKind(e.target.value)} className="h-10 rounded-md border border-input bg-card px-3 text-sm">
            {Object.entries(POST_KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div className="grid gap-1.5"><Label htmlFor="title">Title</Label><Input id="title" required minLength={3} maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} /></div>
        <div className="grid gap-1.5"><Label htmlFor="body">Message</Label><Textarea id="body" required minLength={3} maxLength={2000} rows={6} value={body} onChange={(e) => setBody(e.target.value)} /></div>
        <div className="grid gap-1.5">
          <Label htmlFor="hood">Neighbourhood (optional)</Label>
          <select id="hood" value={hood} onChange={(e) => setHood(e.target.value)} className="h-10 rounded-md border border-input bg-card px-3 text-sm">
            <option value="">Whole town</option>
            {(hoods.data ?? []).map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}
          </select>
        </div>
        <div className="grid gap-1.5"><Label>Photos (optional)</Label><ImageUploader value={images} onChange={setImages} /></div>
        {err ? <p role="alert" className="text-sm font-medium text-destructive">{err}</p> : null}
        <Button type="submit" disabled={m.isPending} className="justify-self-start">{m.isPending ? "Sending…" : "Send for review"}</Button>
      </form>
    </div>
  );
}
