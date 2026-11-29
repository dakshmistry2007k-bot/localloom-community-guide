import { Link } from "@tanstack/react-router";
import { Menu, ShieldCheck, LogOut, User, X, Store } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { BrandMark } from "./BrandMark";
import { TOWN } from "@/config/brand";

const NAV = [
  { to: "/directory", label: "Directory" },
  { to: "/whats-on", label: "Events & news" },
  { to: "/board", label: "Community" },
] as const;

const linkClass = "rounded-full px-3.5 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground";

export function SiteHeader() {
  const { session, me, isAdmin, signOut, ready } = useAuth();
  const [open, setOpen] = useState(false);

  const closeMenu = () => setOpen(false);

  return (
    <header className="no-print sticky top-0 z-40 border-b border-border/70 bg-background/90 backdrop-blur-xl">
      <div className="mx-auto flex h-[4.5rem] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link to="/" aria-label={`${TOWN.fallbackName} home`} className="shrink-0" onClick={closeMenu}>
          <BrandMark townName={TOWN.fallbackName} />
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={linkClass}
              activeProps={{ className: "bg-secondary text-foreground" }}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {isAdmin ? (
            <Button asChild variant="ghost" size="sm"><Link to="/admin"><ShieldCheck className="size-4" /> Review queue</Link></Button>
          ) : null}
          {session ? (
            <>
              <Button asChild variant="ghost" size="sm"><Link to="/account"><User className="size-4" /> {me?.displayName ?? "Account"}</Link></Button>
              <Button variant="outline" size="sm" onClick={() => void signOut()}><LogOut className="size-4" /> Sign out</Button>
            </>
          ) : ready ? (
            <Button asChild variant="ghost" size="sm"><Link to="/login">Sign in</Link></Button>
          ) : null}
          <Button asChild size="sm" className="rounded-full px-4"><Link to="/add-business"><Store className="size-4" /> Add your business</Link></Button>
        </div>

        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="mobile-navigation"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X /> : <Menu />}
        </Button>
      </div>

      {open ? (
        <div id="mobile-navigation" className="border-t border-border bg-background px-4 py-4 sm:px-6 lg:hidden">
          <nav className="mx-auto flex max-w-7xl flex-col gap-1" aria-label="Mobile navigation">
            {NAV.map((item) => (
              <Link key={item.to} to={item.to} onClick={closeMenu} className="rounded-xl px-3 py-3 text-sm font-medium hover:bg-secondary" activeProps={{ className: "bg-secondary text-foreground" }}>
                {item.label}
              </Link>
            ))}
            <Link to="/add-business" onClick={closeMenu} className="mt-2 flex items-center gap-2 rounded-xl bg-primary px-3 py-3 text-sm font-semibold text-primary-foreground">
              <Store className="size-4" /> Add your business
            </Link>
            {isAdmin ? <Link to="/admin" onClick={closeMenu} className="rounded-xl px-3 py-3 text-sm font-medium hover:bg-secondary">Review queue</Link> : null}
            {session ? (
              <>
                <Link to="/account" onClick={closeMenu} className="rounded-xl px-3 py-3 text-sm font-medium hover:bg-secondary">My account</Link>
                <button onClick={() => { closeMenu(); void signOut(); }} className="rounded-xl px-3 py-3 text-left text-sm font-medium hover:bg-secondary">Sign out</button>
              </>
            ) : ready ? <Link to="/login" onClick={closeMenu} className="rounded-xl px-3 py-3 text-sm font-medium hover:bg-secondary">Sign in</Link> : null}
          </nav>
        </div>
      ) : null}
    </header>
  );
}
