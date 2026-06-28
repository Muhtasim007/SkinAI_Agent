"use client";

import * as React from "react";
import { Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type PreferenceRecord = Record<string, unknown>;

export function PreferencePanel({
  preferences,
  onSave,
  onDelete,
}: {
  preferences: PreferenceRecord | null;
  onSave: (preferences: PreferenceRecord) => void;
  onDelete: () => void;
}) {
  const [draft, setDraft] = React.useState<PreferenceRecord>(() => preferences ?? {});

  React.useEffect(() => {
    queueMicrotask(() => setDraft(preferences ?? {}));
  }, [preferences]);

  return (
    <section className="space-y-4 p-4">
      <div>
        <h2 className="text-sm font-semibold">Personalization Preferences</h2>
        <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">
          Optional DB-backed skincare preferences. These guide product ranking but safety policy always has priority.
        </p>
      </div>

      {!preferences ? (
        <p className="rounded-xl border border-dashed border-slate-200 p-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          No preferences saved yet. Add optional preferences to personalize future recommendations.
        </p>
      ) : (
        <div className="rounded-xl border border-teal-200 bg-teal-50 p-3 text-xs text-teal-900 dark:border-teal-900/50 dark:bg-teal-950/30 dark:text-teal-100">
          Personalization active. Future recommendations can reflect these preferences when safety allows.
        </div>
      )}

      <div className="grid gap-3">
        <SelectField label="Skin sensitivity" value={stringValue(draft.skinSensitivity, "unknown")} options={["unknown", "low", "medium", "high"]} onChange={(value) => setDraftValue(setDraft, "skinSensitivity", value)} />
        <SelectField label="Preferred texture" value={stringValue(draft.preferredTexture, "no_preference")} options={["no_preference", "gel", "cream", "lotion", "lightweight", "rich"]} onChange={(value) => setDraftValue(setDraft, "preferredTexture", value)} />
        <SelectField label="Fragrance preference" value={stringValue(draft.fragrancePreference, "no_preference")} options={["no_preference", "fragrance_free", "light_fragrance_ok"]} onChange={(value) => setDraftValue(setDraft, "fragrancePreference", value)} />
        <SelectField label="Routine complexity" value={stringValue(draft.routineComplexity, "standard")} options={["minimal", "standard", "advanced"]} onChange={(value) => setDraftValue(setDraft, "routineComplexity", value)} />
        <SelectField label="Sunscreen preference" value={stringValue(draft.sunscreenPreference, "no_preference")} options={["no_preference", "mineral", "chemical", "hybrid"]} onChange={(value) => setDraftValue(setDraft, "sunscreenPreference", value)} />
        <NumberField label="Budget min" value={numberValue(draft.budgetMin)} onChange={(value) => setDraftValue(setDraft, "budgetMin", value)} />
        <NumberField label="Budget max" value={numberValue(draft.budgetMax)} onChange={(value) => setDraftValue(setDraft, "budgetMax", value)} />
        <TextListField label="Avoided ingredients" value={listValue(draft.avoidedIngredients)} onChange={(value) => setDraftValue(setDraft, "avoidedIngredients", value)} />
        <TextListField label="Preferred ingredients" value={listValue(draft.preferredIngredients)} onChange={(value) => setDraftValue(setDraft, "preferredIngredients", value)} />
        <TextListField label="Known irritants" value={listValue(draft.knownIrritants)} onChange={(value) => setDraftValue(setDraft, "knownIrritants", value)} />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={() => onSave(cleanDraft(draft))} className="bg-teal-600 text-white hover:bg-teal-700 dark:bg-teal-400 dark:text-slate-950">
          <Save className="h-4 w-4" />
          Save preferences
        </Button>
        <Button type="button" variant="outline" onClick={onDelete}>
          <Trash2 className="h-4 w-4" />
          Delete preferences
        </Button>
      </div>

      <div className="border-t border-slate-100 pt-4 dark:border-slate-800 space-y-2">
        <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">Application Guide</h3>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            if (typeof window !== "undefined") {
              localStorage.removeItem("skinagent.appGuideChecklist.dismissed");
              window.location.reload();
            }
          }}
          className="w-full text-xs"
        >
          Reset Features Guide Checklist
        </Button>
      </div>
    </section>
  );
}

function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="grid gap-1 text-xs">
      <span className="font-medium text-slate-700 dark:text-slate-300">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-teal-500/40 dark:border-slate-800 dark:bg-slate-900"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option.replace(/_/g, " ")}
          </option>
        ))}
      </select>
    </label>
  );
}

function NumberField({ label, value, onChange }: { label: string; value: string; onChange: (value?: number) => void }) {
  return (
    <div className="grid gap-1">
      <Label className="text-xs">{label}</Label>
      <Input
        type="number"
        min={0}
        value={value}
        onChange={(event) => onChange(event.target.value ? Number(event.target.value) : undefined)}
        placeholder="Optional"
      />
    </div>
  );
}

function TextListField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string[]) => void;
}) {
  return (
    <div className="grid gap-1">
      <Label className="text-xs">{label}</Label>
      <Input
        value={value}
        onChange={(event) =>
          onChange(
            event.target.value
              .split(",")
              .map((item) => item.trim())
              .filter(Boolean),
          )
        }
        placeholder="comma-separated, optional"
      />
    </div>
  );
}

function setDraftValue(setDraft: React.Dispatch<React.SetStateAction<PreferenceRecord>>, key: string, value: unknown) {
  setDraft((prev) => ({ ...prev, [key]: value }));
}

function stringValue(value: unknown, fallback: string) {
  return typeof value === "string" ? value : fallback;
}

function numberValue(value: unknown) {
  return typeof value === "number" ? String(value) : "";
}

function listValue(value: unknown) {
  return Array.isArray(value) ? value.map(String).join(", ") : "";
}

function cleanDraft(draft: PreferenceRecord) {
  const next: PreferenceRecord = { ...draft };
  for (const key of Object.keys(next)) {
    if (next[key] === "" || next[key] === undefined) delete next[key];
  }
  return next;
}
