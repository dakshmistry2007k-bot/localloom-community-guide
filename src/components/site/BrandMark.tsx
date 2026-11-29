import { BRAND } from "@/config/brand";
import { cn } from "@/lib/utils";

/** Swappable logo: a location pin, "find what's local". */
export function BrandGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn("size-8", className)}>
      <rect width="32" height="32" rx="9" className="fill-primary" />
      <path d="M16 6.5c-4.1 0-7.3 3.2-7.3 7.2 0 5.3 7.3 11.8 7.3 11.8s7.3-6.5 7.3-11.8c0-4-3.2-7.2-7.3-7.2z" className="fill-accent" />
      <circle cx="16" cy="13.7" r="2.8" className="fill-primary" />
    </svg>
  );
}

export function BrandMark({ townName, className }: { townName?: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <BrandGlyph />
      <span className="flex flex-col leading-none">
        <span className="font-display text-xl font-semibold tracking-[0.08em]">{BRAND.name}</span>
        {townName ? <span className="mt-0.5 text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">{townName}</span> : null}
      </span>
    </span>
  );
}
