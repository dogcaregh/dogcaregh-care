"use client";

import type { ShopProductVariant, ShopVariantAvailability } from "@/types/shop";
import { ghsToPesewas, pesewasToGhs } from "@/lib/shop/money";

export type DraftVariant = Omit<ShopProductVariant, "id" | "created_at" | "product_id"> & {
  id?: string;
  _dirty?: boolean;
  _deleted?: boolean;
};

const AVAILABILITY: ShopVariantAvailability[] = ["in_stock", "on_order", "unavailable"];

interface Props {
  variants: DraftVariant[];
  onChange: (variants: DraftVariant[]) => void;
}

function emptyVariant(sortOrder: number): DraftVariant {
  return {
    sku: null,
    label: "",
    weight_kg: null,
    net_qty_g: null,
    stock_qty: null,
    is_default: false,
    price_pesewas: 0,
    compare_at_pesewas: null,
    cost_pesewas: null,
    availability: "in_stock",
    sort_order: sortOrder,
    _dirty: true,
  };
}

export function VariantTable({ variants, onChange }: Props) {
  function add() {
    onChange([...variants, emptyVariant(variants.length)]);
  }

  function remove(idx: number) {
    const v = variants[idx];
    if (v.id) {
      // Mark for deletion; will be flushed on next save
      onChange(variants.map((item, i) => i === idx ? { ...item, _deleted: true } : item));
    } else {
      onChange(variants.filter((_, i) => i !== idx));
    }
  }

  function update(idx: number, patch: Partial<DraftVariant>) {
    onChange(variants.map((v, i) => i === idx ? { ...v, ...patch, _dirty: true } : v));
  }

  const visible = variants.filter(v => !v._deleted);

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-xl border border-white/10">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b border-white/10 text-left text-xs text-white/40">
              <th className="px-3 py-2 font-semibold">Default</th>
              <th className="px-3 py-2 font-semibold">Label</th>
              <th className="px-3 py-2 font-semibold">Weight (kg)</th>
              <th className="px-3 py-2 font-semibold">Net qty (g)</th>
              <th className="px-3 py-2 font-semibold">Price (GHS)</th>
              <th className="px-3 py-2 font-semibold">Compare at</th>
              <th className="px-3 py-2 font-semibold">Cost</th>
              <th className="px-3 py-2 font-semibold">SKU</th>
              <th className="px-3 py-2 font-semibold">Stock</th>
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 && (
              <tr>
                <td colSpan={10} className="px-3 py-4 text-center text-xs text-white/30">
                  No variants yet — add one below
                </td>
              </tr>
            )}
            {visible.map((v) => {
              const idx = variants.indexOf(v);
              return (
                <tr key={v.id ?? idx} className="border-b border-white/5 last:border-0">
                  <td className="px-3 py-2 text-center">
                    <input
                      type="checkbox"
                      checked={v.is_default}
                      className="accent-[#00b096]"
                      onChange={e => {
                        const checked = e.target.checked;
                        // only one default allowed — unset others when setting this one
                        onChange(variants.map((item) =>
                          variants.indexOf(item) === idx
                            ? { ...item, is_default: checked, _dirty: true }
                            : checked ? { ...item, is_default: false, _dirty: item._dirty || item.is_default }
                                       : item
                        ));
                      }}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      className="w-28 bg-transparent text-white outline-none placeholder-white/30"
                      placeholder="e.g. 10 kg"
                      value={v.label}
                      onChange={e => update(idx, { label: e.target.value })}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      step="0.001"
                      className="w-20 bg-transparent text-white outline-none"
                      value={v.weight_kg ?? ""}
                      onChange={e => update(idx, { weight_kg: e.target.value ? Number(e.target.value) : null })}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      step="1"
                      className="w-20 bg-transparent text-white outline-none"
                      placeholder="—"
                      value={v.net_qty_g ?? ""}
                      onChange={e => update(idx, { net_qty_g: e.target.value ? Number(e.target.value) : null })}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      step="0.01"
                      className="w-24 bg-transparent text-white outline-none"
                      value={pesewasToGhs(v.price_pesewas)}
                      onChange={e => update(idx, { price_pesewas: ghsToPesewas(Number(e.target.value)) })}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      step="0.01"
                      className="w-24 bg-transparent text-white/60 outline-none"
                      placeholder="—"
                      value={v.compare_at_pesewas != null ? pesewasToGhs(v.compare_at_pesewas) : ""}
                      onChange={e => update(idx, { compare_at_pesewas: e.target.value ? ghsToPesewas(Number(e.target.value)) : null })}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      step="0.01"
                      className="w-24 bg-transparent text-white/60 outline-none"
                      placeholder="—"
                      value={v.cost_pesewas != null ? pesewasToGhs(v.cost_pesewas) : ""}
                      onChange={e => update(idx, { cost_pesewas: e.target.value ? ghsToPesewas(Number(e.target.value)) : null })}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      className="w-24 bg-transparent text-xs text-white/60 outline-none"
                      value={v.sku ?? ""}
                      onChange={e => update(idx, { sku: e.target.value || null })}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <select
                      className="bg-transparent text-xs text-white/70 outline-none"
                      value={v.availability}
                      onChange={e => update(idx, { availability: e.target.value as ShopVariantAvailability })}
                    >
                      {AVAILABILITY.map(a => (
                        <option key={a} value={a}>{a.replace("_", " ")}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      onClick={() => remove(idx)}
                      className="text-xs text-red-400 hover:text-red-300"
                    >
                      ×
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <button
        type="button"
        onClick={add}
        className="text-sm font-semibold transition"
        style={{ color: "#00b096" }}
      >
        + Add variant
      </button>
    </div>
  );
}
