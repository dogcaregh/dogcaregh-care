"use client";

import React from "react";
import type { ShopFoodForm, ShopSizeClass } from "@/types/shop";

const iStyle: React.CSSProperties = {
  backgroundColor: "rgba(255,255,255,0.12)",
  border: "1px solid rgba(255,255,255,0.45)",
  color: "white",
};

export type FoodProfileDraft = {
  food_form?: ShopFoodForm;
  kcal_per_kg?: number;
  protein_pct?: number;
  fat_pct?: number;
  fibre_pct?: number;
  moisture_pct?: number;
};

const FOOD_FORMS: ShopFoodForm[] = ["dry", "wet", "raw", "freeze_dried", "dehydrated", "topping"];
const LIFE_STAGES = ["puppy", "adult", "senior", "all_life_stages"] as const;
const SIZE_CLASSES: ShopSizeClass[] = ["toy", "small", "medium", "large", "giant"];

interface Props {
  profile: FoodProfileDraft;
  onProfileChange: (v: FoodProfileDraft) => void;
  lifeStages: string[];
  onLifeStagesChange: (v: string[]) => void;
  sizeClasses: ShopSizeClass[];
  onSizeClassesChange: (v: ShopSizeClass[]) => void;
  allergens: { id: string; label: string; slug: string }[];
  allergenTags: string[];
  onAllergenTagsChange: (slugs: string[]) => void;
}

function toggle<T>(arr: T[], item: T): T[] {
  return arr.includes(item) ? arr.filter(x => x !== item) : [...arr, item];
}

export function FoodBlock({
  profile,
  onProfileChange,
  lifeStages,
  onLifeStagesChange,
  sizeClasses,
  onSizeClassesChange,
  allergens,
  allergenTags,
  onAllergenTagsChange,
}: Props) {
  function setProfile<K extends keyof FoodProfileDraft>(key: K, val: FoodProfileDraft[K]) {
    onProfileChange({ ...profile, [key]: val });
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-white/50">
            Food form
          </label>
          <select
            className="w-full rounded-xl border border-white/30 bg-white/10 px-3 py-2.5 text-sm text-white outline-none focus:border-[#00b096]/50"
            style={iStyle}
            value={profile.food_form ?? ""}
            onChange={e => setProfile("food_form", (e.target.value as ShopFoodForm) || undefined)}
          >
            <option value="">— select —</option>
            {FOOD_FORMS.map(f => (
              <option key={f} value={f}>{f.replace(/_/g, " ")}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-white/50">
            kcal / kg
          </label>
          <input
            type="number"
            className="w-full rounded-xl border border-white/30 bg-white/10 px-3 py-2.5 text-sm text-white outline-none focus:border-[#00b096]/50"
            style={iStyle}
            placeholder="e.g. 3800"
            value={profile.kcal_per_kg ?? ""}
            onChange={e => setProfile("kcal_per_kg", e.target.value ? Number(e.target.value) : undefined)}
          />
        </div>
      </div>

      <div className="grid gap-4 grid-cols-2 sm:grid-cols-4">
        {(["protein_pct", "fat_pct", "fibre_pct", "moisture_pct"] as const).map(key => (
          <div key={key}>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-white/50">
              {key.replace("_pct", " %").replace(/_/g, " ")}
            </label>
            <input
              type="number"
              step="0.1"
              className="w-full rounded-xl border border-white/30 bg-white/10 px-3 py-2.5 text-sm text-white outline-none focus:border-[#00b096]/50"
              style={iStyle}
              placeholder="0.0"
              value={profile[key] != null ? String(profile[key]) : ""}
              onChange={e => setProfile(key, e.target.value ? Number(e.target.value) : undefined)}
            />
          </div>
        ))}
      </div>

      <div>
        <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-white/50">
          Life stages
        </label>
        <div className="flex flex-wrap gap-2">
          {LIFE_STAGES.map(stage => {
            const active = lifeStages.includes(stage);
            return (
              <button
                key={stage}
                type="button"
                onClick={() => onLifeStagesChange(toggle(lifeStages, stage))}
                className="rounded-full px-3 py-1 text-xs font-semibold transition"
                style={active
                  ? { backgroundColor: "rgba(0,176,150,.18)", color: "#00b096" }
                  : { backgroundColor: "rgba(255,255,255,.06)", color: "rgba(255,255,255,.5)" }
                }
              >
                {stage.replace(/_/g, " ")}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-white/50">
          Suitable for sizes
        </label>
        <div className="flex flex-wrap gap-2">
          {SIZE_CLASSES.map(sc => {
            const active = sizeClasses.includes(sc);
            return (
              <button
                key={sc}
                type="button"
                onClick={() => onSizeClassesChange(toggle(sizeClasses, sc))}
                className="rounded-full px-3 py-1 text-xs font-semibold transition"
                style={active
                  ? { backgroundColor: "rgba(0,176,150,.18)", color: "#00b096" }
                  : { backgroundColor: "rgba(255,255,255,.06)", color: "rgba(255,255,255,.5)" }
                }
              >
                {sc}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-white/50">
          Allergens present
        </label>
        <div className="flex flex-wrap gap-2">
          {allergens.map(a => {
            const active = allergenTags.includes(a.slug);
            return (
              <button
                key={a.id}
                type="button"
                onClick={() => onAllergenTagsChange(toggle(allergenTags, a.slug))}
                className="rounded-full px-3 py-1 text-xs font-semibold transition"
                style={active
                  ? { backgroundColor: "rgba(220,38,38,.18)", color: "#f87171" }
                  : { backgroundColor: "rgba(255,255,255,.06)", color: "rgba(255,255,255,.5)" }
                }
              >
                {a.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
