import { useEffect, useState, type FormEvent } from "react";
import { Globe, Lock, Save } from "lucide-react";
import type { SiteSettingRecord } from "@shared/types/cms";
import { fetchAdminSettings, saveAdminSettings } from "@/lib/adminApi";
import { usePageMeta } from "@/lib/seo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const MULTILINE_KEYS = new Set([
  "hero_supporting_statement",
  "default_seo_description",
]);

export function AdminSettingsPage() {
  usePageMeta({
    title: "Website Settings",
    canonicalPath: "/admin/settings",
    noIndex: true,
  });

  const [settings, setSettings] = useState<SiteSettingRecord[]>([]);
  const [values, setValues] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    fetchAdminSettings()
      .then((res) => {
        setSettings(res.items);
        const map: Record<string, string> = {};
        for (const item of res.items) {
          map[item.key] = item.value;
        }
        setValues(map);
        setLoading(false);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load settings.");
        setLoading(false);
      });
  }, []);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSavedNotice(null);
    try {
      const payload = settings.map((s) => ({
        key: s.key,
        value: values[s.key] ?? "",
      }));
      const res = await saveAdminSettings(payload);
      setSettings(res.items);
      setSavedNotice("Website settings saved to D1.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save settings.");
    } finally {
      setSaving(false);
    }
  };

  const publicSettings = settings.filter((s) => s.is_public);
  const privateSettings = settings.filter((s) => !s.is_public);

  return (
    <div className="space-y-8">
      <div className="border-b border-silver pb-6">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-forest">
          Admin · Configuration
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-ink">
          Website Settings
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Edit public brand messaging, SEO defaults, verified social profiles, and
          private Resend email notification routing.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
        >
          {error}
        </div>
      )}
      {savedNotice && (
        <div
          role="status"
          className="rounded-lg border border-forest/30 bg-forest/10 px-4 py-3 text-sm text-forest"
        >
          {savedNotice}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading settings...</p>
      ) : (
        <form onSubmit={handleSave} className="space-y-8">
          <section className="rounded-xl border border-silver bg-pure p-6">
            <div className="flex items-center gap-2 border-b border-silver pb-4">
              <Globe className="h-4 w-4 text-forest" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-ink">
                Public Brand, SEO & Social Links
              </h2>
              <Badge variant="forest" className="ml-auto">
                Public
              </Badge>
            </div>
            <div className="mt-5 space-y-5">
              {publicSettings.map((setting) => (
                <div key={setting.key} className="space-y-1.5">
                  <label
                    htmlFor={`setting-${setting.key}`}
                    className="block font-mono text-xs uppercase tracking-wider text-ink"
                  >
                    {setting.key.replace(/_/g, " ")}
                  </label>
                  {setting.description && (
                    <p className="text-xs text-muted-foreground">
                      {setting.description}
                    </p>
                  )}
                  {MULTILINE_KEYS.has(setting.key) ? (
                    <Textarea
                      id={`setting-${setting.key}`}
                      rows={3}
                      value={values[setting.key] ?? ""}
                      onChange={(e) =>
                        setValues({ ...values, [setting.key]: e.target.value })
                      }
                    />
                  ) : (
                    <Input
                      id={`setting-${setting.key}`}
                      value={values[setting.key] ?? ""}
                      onChange={(e) =>
                        setValues({ ...values, [setting.key]: e.target.value })
                      }
                    />
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-silver bg-pure p-6">
            <div className="flex items-center gap-2 border-b border-silver pb-4">
              <Lock className="h-4 w-4 text-amber" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-ink">
                Private Contact & Email Notification Routing
              </h2>
              <Badge variant="amber" className="ml-auto">
                Private · Server-Only
              </Badge>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              These values are never returned by public API endpoints. The Resend
              API key itself is stored exclusively as a Cloudflare Worker secret (
              <code className="font-mono">RESEND_API_KEY</code>).
            </p>
            <div className="mt-5 space-y-5">
              {privateSettings.map((setting) => (
                <div key={setting.key} className="space-y-1.5">
                  <label
                    htmlFor={`setting-${setting.key}`}
                    className="block font-mono text-xs uppercase tracking-wider text-ink"
                  >
                    {setting.key.replace(/_/g, " ")}
                  </label>
                  {setting.description && (
                    <p className="text-xs text-muted-foreground">
                      {setting.description}
                    </p>
                  )}
                  <Input
                    id={`setting-${setting.key}`}
                    value={values[setting.key] ?? ""}
                    onChange={(e) =>
                      setValues({ ...values, [setting.key]: e.target.value })
                    }
                  />
                </div>
              ))}
            </div>
          </section>

          <div className="flex justify-end">
            <Button type="submit" size="lg" disabled={saving}>
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>{saving ? "Saving..." : "Save Settings"}</span>
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
