import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { CategoryRecord } from "@shared/types/cms";
import {
  createAdminCategory,
  deleteAdminCategory,
  type CategoryKind,
} from "@/lib/adminApi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface CategoryManagerProps {
  kind: CategoryKind;
  title: string;
  categories: CategoryRecord[];
  onChanged: () => void;
}

export function CategoryManager({
  kind,
  title,
  categories,
  onChanged,
}: CategoryManagerProps) {
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAdd = async () => {
    if (!name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      await createAdminCategory(kind, {
        name: name.trim(),
        description: "",
        display_order: categories.length,
      });
      setName("");
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create category.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    try {
      await deleteAdminCategory(kind, id);
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete category.");
    }
  };

  return (
    <div className="rounded-xl border border-silver bg-pure p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-forest">
            {title}
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Used for filtering and organizing published items.
          </p>
        </div>
        <div className="flex gap-2">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAdd();
              }
            }}
            placeholder="New category name"
            className="h-9 w-48"
          />
          <Button
            type="button"
            size="sm"
            disabled={saving || !name.trim()}
            onClick={handleAdd}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add</span>
          </Button>
        </div>
      </div>

      {error && <p className="mt-2 text-xs text-destructive">{error}</p>}

      {categories.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {categories.map((cat) => (
            <span
              key={cat.id}
              className="inline-flex items-center gap-1.5 rounded-md border border-silver bg-ivory px-2.5 py-1 font-mono text-xs text-navy"
            >
              <span>{cat.name}</span>
              <button
                type="button"
                aria-label={`Delete category ${cat.name}`}
                onClick={() => handleDelete(cat.id)}
                className="cursor-pointer rounded p-0.5 text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
