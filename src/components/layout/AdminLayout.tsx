import { useEffect, useState } from "react";
import { Link, NavLink, Outlet } from "react-router";
import {
  ArrowUpRight,
  BookOpen,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  Lock,
  Mail,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { ADMIN_NAV, BRAND } from "@shared/constants/brand";
import { ApiError } from "@/lib/api";
import { fetchAdminMe, type AdminIdentityResponse } from "@/lib/adminApi";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NAV_ICONS: Record<string, typeof LayoutDashboard> = {
  "/admin": LayoutDashboard,
  "/admin/library": BookOpen,
  "/admin/workshop": Wrench,
  "/admin/expertise": Layers,
  "/admin/messages": Mail,
  "/admin/media": ImageIcon,
  "/admin/settings": Settings,
};

export function AdminLayout() {
  const [identity, setIdentity] = useState<AdminIdentityResponse["identity"] | null>(
    null
  );
  const [authState, setAuthState] = useState<"loading" | "authorized" | "denied">(
    "loading"
  );
  const [authError, setAuthError] = useState<string>("");
  const [authStatus, setAuthStatus] = useState<number>(401);

  useEffect(() => {
    const controller = new AbortController();
    fetchAdminMe(controller.signal)
      .then((res) => {
        setIdentity(res.identity);
        setAuthState("authorized");
      })
      .catch((err) => {
        if (err?.name === "AbortError") return;
        if (err instanceof ApiError) {
          setAuthStatus(err.status);
          setAuthError(err.message);
        } else {
          setAuthStatus(401);
          setAuthError("Unable to verify Cloudflare Access identity.");
        }
        setAuthState("denied");
      });
    return () => controller.abort();
  }, []);

  if (authState === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory px-4 text-navy">
        <div className="space-y-3 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg bg-ink text-amber">
            <Lock className="h-5 w-5 animate-pulse" aria-hidden="true" />
          </div>
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">
            Verifying Cloudflare Zero Trust Access...
          </p>
        </div>
      </div>
    );
  }

  if (authState === "denied") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory px-4 py-12 text-navy">
        <div className="w-full max-w-lg rounded-xl border border-silver bg-pure p-8 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-destructive">
                HTTP {authStatus} · Admin Access Protected
              </p>
              <h1 className="font-display text-xl font-bold text-ink">
                Authentication Required
              </h1>
            </div>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            {authError ||
              "This studio CMS is protected server-side by Cloudflare Zero Trust Access and an explicit admin email allowlist."}
          </p>

          <div className="mt-5 rounded-lg border border-silver bg-ivory p-4 text-xs leading-relaxed text-navy/80">
            <p className="font-mono font-medium uppercase tracking-wider text-ink">
              Access Configuration
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-4">
              <li>
                In production, sign in through your Cloudflare Zero Trust Access
                policy protecting <code className="font-mono">/admin</code> and{" "}
                <code className="font-mono">/api/admin/*</code>.
              </li>
              <li>
                For local development, copy{" "}
                <code className="font-mono">.dev.vars.example</code> to{" "}
                <code className="font-mono">.dev.vars</code> with{" "}
                <code className="font-mono">ENVIRONMENT=development</code> and{" "}
                <code className="font-mono">DEV_BYPASS_ACCESS_EMAIL</code>.
              </li>
            </ul>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Button
              type="button"
              onClick={() => window.location.reload()}
            >
              Retry verification
            </Button>
            <Button asChild variant="outline">
              <Link to="/">Return to public site</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-ivory text-navy lg:flex-row">
      <aside className="surface-dark flex w-full flex-col border-b border-border lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="flex h-16 items-center justify-between border-b border-border px-5">
          <Link
            to="/admin"
            className="flex items-center gap-2 font-display text-xs font-bold tracking-[0.14em] text-ivory"
          >
            <span>{BRAND.name}</span>
            <span className="rounded bg-amber/15 px-1.5 py-0.5 font-mono text-[10px] font-medium text-amber">
              CMS
            </span>
          </Link>
          <ShieldCheck
            className="h-4 w-4 text-forest"
            aria-label="Verified admin session"
          />
        </div>

        <nav
          aria-label="Admin navigation"
          className="flex flex-wrap gap-1 p-3 lg:flex-1 lg:flex-col"
        >
          {ADMIN_NAV.map((item) => {
            const Icon = NAV_ICONS[item.path] ?? LayoutDashboard;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/admin"}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-amber text-ink"
                      : "text-slate-muted hover:bg-secondary hover:text-ivory"
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-border p-4">
          {identity && (
            <div className="mb-3 rounded-md border border-border bg-navy px-3 py-2">
              <p className="truncate font-mono text-[11px] text-ivory">
                {identity.email}
              </p>
              <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-amber">
                {identity.authMethod === "cloudflare_access"
                  ? "Cloudflare Access"
                  : "Local Dev Session"}
              </p>
            </div>
          )}
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-muted transition-colors hover:text-ivory"
          >
            <span>View public site</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </aside>

      <main className="min-w-0 flex-1 p-5 sm:p-8 lg:p-10">
        <div className="mx-auto max-w-6xl">
          <Outlet context={{ identity }} />
        </div>
      </main>
    </div>
  );
}
