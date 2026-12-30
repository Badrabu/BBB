import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { BRAND, MAIN_NAV } from "@shared/constants/brand";
import { cn } from "@/lib/utils";
import { captureSourceAttribution } from "@/lib/analytics";
import { Button } from "@/components/ui/button";

export function PublicLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { pathname, search } = useLocation();
  const isHome = pathname === "/";

  useEffect(() => {
    captureSourceAttribution(search);
  }, [search]);

  useEffect(() => {
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  const primarySections = MAIN_NAV.filter((item) => item.path !== "/connect");

  return (
    <div className="flex min-h-screen flex-col bg-ivory text-navy">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:text-ivory"
      >
        Skip to main content
      </a>

      {isHome ? (
        <header className="border-b border-silver/60 bg-ivory/95">
          <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-4 sm:px-6">
            <Link
              to="/"
              className="group flex items-center gap-2.5 focus-visible:rounded-md"
            >
              <span
                aria-hidden="true"
                className="flex h-7 w-7 items-center justify-center rounded-md bg-ink font-display text-xs font-bold text-ivory"
              >
                B
                <span className="ml-0.5 inline-block h-1.5 w-1.5 rounded-full bg-amber" />
              </span>
              <span className="font-display text-xs font-bold tracking-[0.16em] text-ink">
                {BRAND.name}
              </span>
            </Link>
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-muted">
              Choose a path
            </span>
          </div>
        </header>
      ) : (
        <header className="sticky top-0 z-40 border-b border-silver/80 bg-ivory/92 backdrop-blur-md">
          <div className="mx-auto flex h-[64px] max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
            <Link
              to="/"
              className="group flex items-center gap-2.5 focus-visible:rounded-md"
            >
              <span
                aria-hidden="true"
                className="flex h-8 w-8 items-center justify-center rounded-md bg-ink font-display text-sm font-bold text-ivory transition-transform duration-200 group-hover:scale-[1.03]"
              >
                B
                <span className="ml-0.5 inline-block h-1.5 w-1.5 rounded-full bg-amber" />
              </span>
              <span className="font-display text-xs font-bold tracking-[0.16em] text-ink sm:text-[13px]">
                {BRAND.name}
              </span>
            </Link>

            <nav
              aria-label="Primary navigation"
              className="hidden items-center gap-1 md:flex"
            >
              {primarySections.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) =>
                    cn(
                      "relative rounded-md px-3 py-2 font-mono text-[11px] font-medium tracking-[0.11em] transition-colors",
                      isActive
                        ? "bg-ink text-ivory"
                        : "text-navy/75 hover:bg-secondary hover:text-ink"
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <span aria-hidden="true" className="mx-1.5 h-4 w-px bg-silver" />
              <NavLink
                to="/connect"
                className={({ isActive }) =>
                  cn(
                    "inline-flex items-center gap-1.5 rounded-md border px-3 py-2 font-mono text-[11px] font-medium tracking-[0.11em] transition-colors",
                    isActive
                      ? "border-amber bg-amber text-ink"
                      : "border-ink/20 bg-pure text-ink hover:border-ink hover:bg-ink hover:text-ivory"
                  )
                }
              >
                <span>CONNECT</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </NavLink>
            </nav>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="md:hidden"
              aria-label={
                mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"
              }
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-primary-nav"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </Button>
          </div>

          {mobileMenuOpen && (
            <nav
              id="mobile-primary-nav"
              aria-label="Mobile navigation"
              className="border-t border-silver bg-pure px-4 py-4 shadow-sm md:hidden"
            >
              <div className="flex flex-col gap-1.5">
                {MAIN_NAV.map((item) => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    className={({ isActive }) =>
                      cn(
                        "flex items-center justify-between rounded-md px-3.5 py-3 transition-colors",
                        isActive
                          ? "bg-ink text-ivory"
                          : "text-navy hover:bg-ivory"
                      )
                    }
                  >
                    <div>
                      <div className="font-mono text-xs font-medium tracking-[0.12em]">
                        {item.label}
                      </div>
                      <div className="mt-0.5 text-xs opacity-70">
                        {item.summary}
                      </div>
                    </div>
                    <ArrowUpRight
                      className="h-4 w-4 opacity-60"
                      aria-hidden="true"
                    />
                  </NavLink>
                ))}
              </div>
            </nav>
          )}
        </header>
      )}

      <main id="main-content" className="flex-1">
        <Outlet />
      </main>

      {isHome ? (
        <footer className="border-t border-silver/70 bg-ivory">
          <div className="mx-auto flex max-w-2xl flex-col items-start justify-between gap-2 px-4 py-6 font-mono text-[11px] text-muted-foreground sm:flex-row sm:items-center sm:px-6">
            <span>
              © {new Date().getFullYear()} {BRAND.name}
            </span>
            <Link
              to="/connect"
              className="transition-colors hover:text-ink"
            >
              Direct contact →
            </Link>
          </div>
        </footer>
      ) : (
        <footer className="surface-dark border-t border-border">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
            <div className="grid gap-10 md:grid-cols-12">
              <div className="space-y-3 md:col-span-6">
                <div className="flex items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="inline-block h-2 w-2 rounded-full bg-amber"
                  />
                  <p className="font-display text-xs font-bold tracking-[0.18em] text-ivory">
                    {BRAND.name}
                  </p>
                </div>
                <p className="font-display text-xl font-semibold tracking-tight text-ivory">
                  {BRAND.headline}
                </p>
                <p className="max-w-md text-sm leading-relaxed text-slate-muted">
                  {BRAND.supportingStatement}
                </p>
              </div>

              <div className="space-y-3 md:col-span-3">
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-amber">
                  Destinations
                </p>
                <ul className="space-y-2.5">
                  {MAIN_NAV.map((item) => (
                    <li key={item.path}>
                      <Link
                        to={item.path}
                        className="font-mono text-xs tracking-wider text-slate-muted transition-colors hover:text-ivory"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-3 md:col-span-3">
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-amber">
                  Direct
                </p>
                <p className="text-sm leading-relaxed text-slate-muted">
                  Books, professional opportunities, and collaborations across
                  data, AI, analytics and economics.
                </p>
                <Link
                  to="/connect"
                  className="inline-flex items-center gap-1.5 font-mono text-xs tracking-wider text-ivory transition-colors hover:text-amber"
                >
                  <span>Start a conversation</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="mt-10 flex flex-col justify-between gap-2 border-t border-border pt-6 font-mono text-[11px] text-slate-muted sm:flex-row">
              <span>
                © {new Date().getFullYear()} {BRAND.name}
              </span>
              <span>BUILT BY BADRDEEN · Powered by Cloudflare</span>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}
