"use client";

import React, { useState } from "react";
import type { AttributeSchemaField } from "@/types/shop";

const iStyle: React.CSSProperties = {
  backgroundColor: "rgba(255,255,255,0.12)",
  border: "1px solid rgba(255,255,255,0.45)",
  color: "white",
};

interface Props {
  value: AttributeSchemaField[];
  onChange: (fields: AttributeSchemaField[]) => void;
}

const TYPES = ["text", "number", "boolean", "select"] as const;

function emptyField(): AttributeSchemaField {
  return { key: "", label: "", type: "text", required: false };
}

export function AttributeSchemaBuilder({ value, onChange }: Props) {
  const [newField, setNewField] = useState<AttributeSchemaField>(emptyField());

  function addField() {
    const key = newField.key.trim().toLowerCase().replace(/\s+/g, "_");
    if (!key || !newField.label.trim()) return;
    if (value.some(f => f.key === key)) return;
    onChange([...value, { ...newField, key }]);
    setNewField(emptyField());
  }

  function removeField(key: string) {
    onChange(value.filter(f => f.key !== key));
  }

  function updateField(key: string, patch: Partial<AttributeSchemaField>) {
    onChange(value.map(f => f.key === key ? { ...f, ...patch } : f));
  }

  return (
    <div className="space-y-3">
      {value.length > 0 && (
        <div className="rounded-xl border border-white/10 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 text-left text-xs text-white/40">
                <th className="px-3 py-2 font-semibold">Key</th>
                <th className="px-3 py-2 font-semibold">Label</th>
                <th className="px-3 py-2 font-semibold">Type</th>
                <th className="px-3 py-2 font-semibold">Options</th>
                <th className="px-3 py-2 font-semibold">Req</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {value.map((f) => (
                <tr key={f.key} className="border-b border-white/5 last:border-0">
                  <td className="px-3 py-2 font-mono text-xs text-white/60">{f.key}</td>
                  <td className="px-3 py-1.5">
                    <input
                      className="w-full rounded-lg border border-white/30 bg-white/10 px-2 py-1 text-sm text-white outline-none focus:border-[#00b096]/60"
                      style={iStyle}
                      value={f.label}
                      onChange={e => updateField(f.key, { label: e.target.value })}
                    />
                  </td>
                  <td className="px-3 py-1.5">
                    <select
                      className="rounded-lg border border-white/30 bg-white/10 px-2 py-1 text-sm text-white outline-none focus:border-[#00b096]/60"
                      style={iStyle}
                      value={f.type}
                      onChange={e => updateField(f.key, { type: e.target.value as AttributeSchemaField["type"] })}
                    >
                      {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </td>
                  <td className="px-3 py-1.5">
                    {f.type === "select" && (
                      <input
                        className="w-full rounded-lg border border-white/30 bg-white/10 px-2 py-1 text-xs text-white/70 placeholder-white/30 outline-none focus:border-[#00b096]/60"
                        style={iStyle}
                        placeholder="opt1,opt2,opt3"
                        value={f.options?.join(",") ?? ""}
                        onChange={e => updateField(f.key, { options: e.target.value.split(",").map(s => s.trim()).filter(Boolean) })}
                      />
                    )}
                  </td>
                  <td className="px-3 py-2 text-center">
                    <input
                      type="checkbox"
                      checked={f.required}
                      onChange={e => updateField(f.key, { required: e.target.checked })}
                      className="accent-[#00b096]"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      onClick={() => removeField(f.key)}
                      className="text-xs text-red-400 hover:text-red-300"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <input
          className="w-32 rounded-lg border border-white/30 bg-white/10 px-3 py-1.5 text-sm text-white placeholder-white/30 outline-none focus:border-[#00b096]/50"
          style={iStyle}
          placeholder="key"
          value={newField.key}
          onChange={e => setNewField(f => ({ ...f, key: e.target.value }))}
        />
        <input
          className="flex-1 min-w-32 rounded-lg border border-white/30 bg-white/10 px-3 py-1.5 text-sm text-white placeholder-white/30 outline-none focus:border-[#00b096]/50"
          style={iStyle}
          placeholder="label"
          value={newField.label}
          onChange={e => setNewField(f => ({ ...f, label: e.target.value }))}
        />
        <select
          className="rounded-lg border border-white/30 bg-white/10 px-3 py-1.5 text-sm text-white outline-none focus:border-[#00b096]/50"
          style={iStyle}
          value={newField.type}
          onChange={e => setNewField(f => ({ ...f, type: e.target.value as AttributeSchemaField["type"] }))}
        >
          {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <label className="flex items-center gap-1.5 text-sm text-white/60">
          <input
            type="checkbox"
            checked={newField.required}
            onChange={e => setNewField(f => ({ ...f, required: e.target.checked }))}
            className="accent-[#00b096]"
          />
          Required
        </label>
        <button
          type="button"
          onClick={addField}
          className="rounded-lg px-3 py-1.5 text-sm font-semibold text-white transition"
          style={{ backgroundColor: "rgba(0,176,150,.18)", color: "#00b096" }}
        >
          + Add field
        </button>
      </div>
    </div>
  );
}
