import { useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { toast } from "sonner";
import { uploadImage, useImageUrls } from "@/lib/images";

export function ImageUploader({ value, onChange, max = 4 }: { value: string[]; onChange: (v: string[]) => void; max?: number }) {
  const [busy, setBusy] = useState(false);
  const urls = useImageUrls(value);
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap gap-2">
        {value.map((p, i) => (
          <div key={p} className="relative size-24 overflow-hidden rounded-lg border border-border bg-muted">
            {urls.data?.[i] ? <img src={urls.data[i]} alt={`Photo ${i + 1}`} className="size-full object-cover" /> : null}
            <button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => onChange(value.filter((x) => x !== p))}
              className="absolute right-1 top-1 rounded-full bg-background/90 p-1"><X className="size-3" /></button>
          </div>
        ))}
        {value.length < max ? (
          <label className="flex size-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border text-xs text-muted-foreground hover:bg-secondary">
            <ImagePlus className="size-5" />{busy ? "Uploading…" : "Add photo"}
            <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" disabled={busy}
              onChange={async (e) => {
                const f = e.target.files?.[0]; e.target.value = "";
                if (!f) return;
                setBusy(true);
                try { onChange([...value, await uploadImage(f)]); } catch (err) { toast.error((err as Error).message); } finally { setBusy(false); }
              }} />
          </label>
        ) : null}
      </div>
      <p className="text-xs text-muted-foreground">Up to {max} photos, 5 MB each. Photos stay private until a moderator approves them.</p>
    </div>
  );
}

export function ImageGallery({ paths, alt }: { paths: string[] | null | undefined; alt: string }) {
  const urls = useImageUrls(paths);
  if (!paths?.length || !urls.data?.length) return null;
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {urls.data.map((u, i) => <img key={u} src={u} alt={`${alt}, photo ${i + 1}`} loading="lazy" className="aspect-[4/3] w-full rounded-xl border border-border object-cover" />)}
    </div>
  );
}
