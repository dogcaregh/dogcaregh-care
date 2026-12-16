"use client";

import { formatPesewas } from "@/lib/shop/money";

interface Variant {
  id: string;
  label: string;
  price_pesewas: number;
  compare_at_pesewas: number | null;
  availability: "in_stock" | "on_order" | "unavailable";
  weight_kg: number | null;
}

interface Props {
  variants: Variant[];
  selected: string;
  onChange: (variantId: string) => void;
}

export function VariantPicker({ variants, selected, onChange }: Props) {
  return (
    <div className="flex flex-wrap gap-2">
      {variants.map(v => {
        const isSelected = v.id === selected;
        const unavailable = v.availability === "unavailable";
        return (
          <button
            key={v.id}
            type="button"
            disabled={unavailable}
            onClick={() => onChange(v.id)}
            className="flex flex-col items-start rounded-xl border px-4 py-3 text-left transition disabled:opacity-40"
            style={isSelected
              ? { borderColor: "#00b096", backgroundColor: "rgba(0,176,150,.06)" }
              : { borderColor: "rgba(0,0,0,.12)", backgroundColor: "white" }
            }
          >
            <span
              className="text-sm font-semibold"
              style={{ color: isSelected ? "#00b096" : "#0a2e30" }}
            >
              {v.label}
            </span>
            <span className="text-sm font-bold" style={{ color: "#0a2e30" }}>
              {formatPesewas(v.price_pesewas)}
            </span>
            {v.compare_at_pesewas && v.compare_at_pesewas > v.price_pesewas && (
              <span className="text-xs text-gray-400 line-through">
                {formatPesewas(v.compare_at_pesewas)}
              </span>
            )}
            {v.availability === "on_order" && (
              <span className="mt-0.5 text-xs text-amber-500">On order</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
