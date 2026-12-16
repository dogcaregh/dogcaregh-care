// All prices are stored as integers in pesewas (GHS × 100).
// Never store or calculate with floats — use pesewas throughout.

export function formatPesewas(pesewas: number): string {
  return "GHS " + (pesewas / 100).toFixed(2);
}

export function pesewasToGhs(pesewas: number): number {
  return pesewas / 100;
}

export function ghsToPesewas(ghs: number): number {
  return Math.round(ghs * 100);
}

export function discountedPesewas(pesewas: number, discountPct: number): number {
  return Math.round(pesewas * (1 - discountPct / 100));
}

export function savingPesewas(original: number, discounted: number): number {
  return original - discounted;
}
