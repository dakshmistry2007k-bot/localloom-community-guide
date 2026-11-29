import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const IMAGE_BUCKET = "community-images";
const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" };

export async function uploadImage(file: File): Promise<string> {
  const ext = EXT[file.type];
  if (!ext) throw new Error("Photos must be JPG, PNG, WebP or GIF");
  if (file.size > 5 * 1024 * 1024) throw new Error("Each photo must be under 5 MB");
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("Sign in to add photos");
  const path = `${data.user.id}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(IMAGE_BUCKET).upload(path, file, { contentType: file.type });
  if (error) throw new Error("That photo couldn't be uploaded. Please try again.");
  return path;
}

/** Photos live in a private bucket; access rules decide who can view each one. */
export function useImageUrls(paths: string[] | null | undefined) {
  const list = (paths ?? []).filter((p) => typeof p === "string");
  return useQuery({
    queryKey: ["image-urls", list],
    enabled: list.length > 0,
    staleTime: 30 * 60 * 1000,
    queryFn: async () => {
      const { data } = await supabase.storage.from(IMAGE_BUCKET).createSignedUrls(list, 60 * 60);
      return (data ?? []).flatMap((d) => (d.signedUrl ? [d.signedUrl] : []));
    },
  });
}
