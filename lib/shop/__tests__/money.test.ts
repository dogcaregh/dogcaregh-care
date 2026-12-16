import { describe, it, expect } from "vitest";
import {
  formatPesewas,
  pesewasToGhs,
  ghsToPesewas,
  discountedPesewas,
  savingPesewas,
} from "../money";

describe("formatPesewas", () => {
  it("formats whole ghanaian cedis", () => {
    expect(formatPesewas(10000)).toBe("GHS 100.00");
  });

  it("formats pesewas with two decimal places", () => {
    expect(formatPesewas(5050)).toBe("GHS 50.50");
  });

  it("formats zero", () => {
    expect(formatPesewas(0)).toBe("GHS 0.00");
  });

  it("formats single pesewa", () => {
    expect(formatPesewas(1)).toBe("GHS 0.01");
  });
});

describe("ghsToPesewas", () => {
  it("converts whole GHS", () => {
    expect(ghsToPesewas(100)).toBe(10000);
  });

  it("rounds sub-pesewa values correctly", () => {
    expect(ghsToPesewas(50.5)).toBe(5050);
    expect(ghsToPesewas(1.01)).toBe(101);
  });

  it("converts zero", () => {
    expect(ghsToPesewas(0)).toBe(0);
  });
});

describe("pesewasToGhs", () => {
  it("converts pesewas to GHS", () => {
    expect(pesewasToGhs(10000)).toBe(100);
    expect(pesewasToGhs(5050)).toBe(50.5);
  });
});

describe("discountedPesewas", () => {
  it("applies 10% discount", () => {
    expect(discountedPesewas(10000, 10)).toBe(9000);
  });

  it("applies 0% discount (no change)", () => {
    expect(discountedPesewas(10000, 0)).toBe(10000);
  });

  it("rounds correctly", () => {
    // 10000 * 0.85 = 8500 — exact
    expect(discountedPesewas(10000, 15)).toBe(8500);
    // 10001 * 0.85 = 8500.85 → rounds to 8501
    expect(discountedPesewas(10001, 15)).toBe(8501);
  });
});

describe("savingPesewas", () => {
  it("calculates saving", () => {
    expect(savingPesewas(10000, 9000)).toBe(1000);
  });

  it("zero saving when equal", () => {
    expect(savingPesewas(10000, 10000)).toBe(0);
  });
});
