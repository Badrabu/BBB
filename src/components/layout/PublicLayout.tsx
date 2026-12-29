import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router";
import { Menu, X } from "lucide-react";
import { BRAND, MAIN_NAV } from "@shared/constants/brand";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export function PublicLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-ivory text-navy">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-navy focus:px-4 focus:py-2 focus:text-sm focus:text-ivory"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-40 border-b border-silver/80 bg-ivory/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="flex items-center gap-2.5 font-display text-sm font-bold tracking-[0.14em] text-navy transition-opacity hover:opacity-80"
          >
            <span className="inline-block h-2 w-2 rounded-full bg-amber" />
            <span>{BRAND.name}</span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-1 md:flex"
          >
            {MAIN_NAV.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  cn(
                    "rounded-md px-3.5 py-2 font-mono text-xs tracking-wider transition-colors",
                    isActive
                      ? "bg-navy text-ivory"
                      : "text-navy/75 hover:bg-secondary hover:text-navy"
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>

        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="border-t border-silver bg-ivory px-4 py-4 md:hidden"
          >
            <div className="flex flex-col gap-1">
              {MAIN_NAV.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      "rounded-md px-3 py-2.5 font-mono text-xs tracking-wider transition-colors",
                      isActive
                        ? "bg-navy text-ivory"
                        : "text-navy/80 hover:bg-secondary hover:text-navy"
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
          </nav>
        )}
      </header>

      <main id="main-content" className="flex-1">
        <Outlet />
      </main>

      <footer className="surface-dark border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
            <div className="max-w-md space-y-3">
              <p className="font-display text-xs font-bold tracking-[0.16em] text-ivory">
                {BRAND.name}
              </p>
              <p className="text-sm leading-relaxed text-slate-muted">
                {BRAND.headline}
              </p>
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              {MAIN_NAV.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className="font-mono text-xs tracking-wider text-slate-muted transition-colors hover:text-ivory"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
          <div className="mt-10 flex flex-col justify-between gap-2 border-t border-border pt-6 font-mono text-[11px] text-slate-muted sm:flex-row">
            <span>© {new Date().getFullYear()} {BRAND.name}</span>
            <span>Hosted on Cloudflare Workers</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
