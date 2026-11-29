import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Heart, ShieldCheck } from "lucide-react";
import { BRAND, TOWN } from "@/config/brand";
import { BrandMark } from "./BrandMark";

export function SiteFooter() {
  return (
    <footer className="no-print mt-20 border-t border-border bg-secondary/45">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_.8fr_1fr] lg:px-8">
        <div className="space-y-4">
          <BrandMark />
          <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">{BRAND.slogan} {BRAND.shortDescription}</p>
          <Link to="/add-business" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">Bring your business to Locally <ArrowUpRight className="size-4" /></Link>
        </div>
        <div className="space-y-3 text-sm">
          <p className="font-semibold">Explore {TOWN.fallbackName}</p>
          <ul className="space-y-2 text-muted-foreground">
            <li><Link to="/directory" className="hover:text-foreground">Business directory</Link></li>
            <li><Link to="/whats-on" className="hover:text-foreground">Events, notices & news</Link></li>
            <li><Link to="/board" className="hover:text-foreground">Community board</Link></li>
            <li><Link to="/login" className="hover:text-foreground">Join the community</Link></li>
          </ul>
        </div>
        <div className="space-y-3 text-sm">
          <p className="flex items-center gap-2 font-semibold"><ShieldCheck className="size-4 text-primary" /> Trust and transparency</p>
          <p className="leading-relaxed text-muted-foreground">Business details show where information came from when a source is available. Residents can flag mistakes, and business owners can request verified access to manage their own listings.</p>
          <p className="text-xs leading-relaxed text-muted-foreground">{TOWN.fallbackName} is a fictional demonstration town. The directory and community content use the supplied Fergie seed dataset; this demo does not represent real businesses or residents.</p>
        </div>
      </div>
      <div className="border-t border-border/70 px-4 py-4 text-center text-xs text-muted-foreground">
        <span>© {BRAND.name} · {TOWN.fallbackName}</span>
        <span className="mx-2">·</span>
        <span className="inline-flex items-center gap-1">Made for local communities <Heart className="size-3 fill-current text-primary" /></span>
      </div>
    </footer>
  );
}
