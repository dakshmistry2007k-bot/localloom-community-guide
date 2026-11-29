import { useState } from "react";
import { toast } from "sonner";
import { Share2, Link2, Mail, MessageCircle, Facebook, Instagram } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function ShareDialog({ title, path }: { title: string; path: string }) {
  const [open, setOpen] = useState(false);
  const url = typeof window !== "undefined" ? new URL(path, window.location.origin).toString() : path;
  const text = encodeURIComponent(`${title}: ${url}`);
  const copy = async (msg = "Link copied") => { await navigator.clipboard.writeText(url); toast.success(msg); };
  const links = [
    { label: "WhatsApp", icon: <MessageCircle />, href: `https://wa.me/?text=${text}` },
    { label: "Facebook", icon: <Facebook />, href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}` },
    { label: "X", icon: <span className="text-sm font-bold">𝕏</span>, href: `https://x.com/intent/post?text=${text}` },
    { label: "Email", icon: <Mail />, href: `mailto:?subject=${encodeURIComponent(title)}&body=${text}` },
  ];
  return (
    <>
      <Button size="sm" variant="outline" className="rounded-full" onClick={() => setOpen(true)}><Share2 /> Share</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Share this post</DialogTitle>
            <DialogDescription className="truncate">{title}</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-2">
            {links.map((l) => (
              <Button key={l.label} variant="outline" asChild><a href={l.href} target="_blank" rel="noopener noreferrer">{l.icon} {l.label}</a></Button>
            ))}
            <Button variant="outline" onClick={async () => { await copy("Link copied. Paste it into your Instagram story or message."); window.open("https://www.instagram.com/", "_blank", "noopener"); }}><Instagram /> Instagram</Button>
            <Button variant="outline" onClick={() => copy()}><Link2 /> Copy link</Button>
          </div>
          {typeof navigator !== "undefined" && "share" in navigator ? (
            <Button onClick={() => navigator.share({ title, url }).catch(() => {})}><Share2 /> More apps on this device</Button>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
