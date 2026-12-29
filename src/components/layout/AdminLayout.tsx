import { Link, NavLink, Outlet } from "react-router";
import { ShieldCheck, ArrowUpRight } from "lucide-react";
import { ADMIN_NAV, BRAND } from "@shared/constants/brand";
import { cn } from "@/lib/utils";

export function AdminLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-ivory text-navy lg:flex-row">
      <aside className="surface-dark w-full border-b border-border lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="flex h-16 items-center justify-between border-b border-border px-5">
          <Link
            to="/admin"
            className="font-display text-xs font-bold tracking-[0.14em] text-ivory"
          >
            {BRAND.name}
            <span className="ml-2 font-mono text-[10px] font-normal text-amber">
              CMS
            </span>
          </Link>
          <ShieldCheck className="h-4 w-4 text-forest" aria-hidden="true" />
        </div>

        <nav
          aria-label="Admin navigation"
          className="flex flex-wrap gap-1 p-3 lg:flex-col"
        >
          {ADMIN_NAV.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/admin"}
              className={({ isActive }) =>
                cn(
                  "rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-amber text-ink"
                    : "text-slate-muted hover:bg-secondary hover:text-ivory"
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden border-t border-border p-4 lg:mt-auto lg:block">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-muted transition-colors hover:text-ivory"
          >
            <span>View public site</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </aside>

      <main className="flex-1 p-6 lg:p-10">
        <Outlet />
      </main>
    </div>
  );
}
