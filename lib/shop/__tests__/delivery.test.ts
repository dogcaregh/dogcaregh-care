import { describe, it, expect } from "vitest";
import { getNextDeliverySlot, DEFAULT_CUTOFFS } from "../delivery";

// All times below are UTC = Africa/Accra (GMT+0, no DST).
// Day integers: 0=Sun 1=Mon 2=Tue 3=Wed 4=Thu 5=Fri 6=Sat

function utc(isoString: string): Date {
  return new Date(isoString);
}

// Find a date that is a specific UTC weekday relative to a known anchor.
// We use the week of 2026-12-14 (Mon) as our test anchor:
//   Mon 2026-12-14, Tue 2026-12-15, Wed 2026-12-16,
//   Thu 2026-12-17, Fri 2026-12-18, Sat 2026-12-19,
//   Sun 2026-12-20, Mon 2026-12-21, Tue 2026-12-22, Wed 2026-12-23

const TUE_1159 = utc("2026-12-15T11:59:00Z");
const TUE_1200 = utc("2026-12-15T12:00:00Z");
const FRI_1659 = utc("2026-12-18T16:59:00Z");
const FRI_1700 = utc("2026-12-18T17:00:00Z");
const SAT_1000 = utc("2026-12-19T10:00:00Z");
const SUN_0900 = utc("2026-12-20T09:00:00Z");

const THIS_WED = "2026-12-16";
const THIS_SUN = "2026-12-20";
const NEXT_WED = "2026-12-23";

describe("getNextDeliverySlot", () => {
  it("Tue 11:59 → Wednesday (same week)", () => {
    const slot = getNextDeliverySlot(TUE_1159, DEFAULT_CUTOFFS);
    expect(slot.slot).toBe("wednesday");
    expect(slot.date).toBe(THIS_WED);
  });

  it("Tue 12:00 (at cutoff) → Sunday", () => {
    const slot = getNextDeliverySlot(TUE_1200, DEFAULT_CUTOFFS);
    expect(slot.slot).toBe("sunday");
    expect(slot.date).toBe(THIS_SUN);
  });

  it("Fri 16:59 → Sunday (same week)", () => {
    const slot = getNextDeliverySlot(FRI_1659, DEFAULT_CUTOFFS);
    expect(slot.slot).toBe("sunday");
    expect(slot.date).toBe(THIS_SUN);
  });

  it("Fri 17:00 (at cutoff) → next Wednesday", () => {
    const slot = getNextDeliverySlot(FRI_1700, DEFAULT_CUTOFFS);
    expect(slot.slot).toBe("wednesday");
    expect(slot.date).toBe(NEXT_WED);
  });

  it("Sat 10:00 → next Wednesday", () => {
    const slot = getNextDeliverySlot(SAT_1000, DEFAULT_CUTOFFS);
    expect(slot.slot).toBe("wednesday");
    expect(slot.date).toBe(NEXT_WED);
  });

  it("Sun 09:00 → next Wednesday", () => {
    const slot = getNextDeliverySlot(SUN_0900, DEFAULT_CUTOFFS);
    expect(slot.slot).toBe("wednesday");
    expect(slot.date).toBe(NEXT_WED);
  });

  it("blacked-out Wednesday → following Sunday", () => {
    const slot = getNextDeliverySlot(TUE_1159, DEFAULT_CUTOFFS, [THIS_WED]);
    expect(slot.slot).toBe("sunday");
    expect(slot.date).toBe(THIS_SUN);
  });

  it("both Wednesday and Sunday blacked out → next Wednesday", () => {
    const slot = getNextDeliverySlot(TUE_1159, DEFAULT_CUTOFFS, [THIS_WED, THIS_SUN]);
    expect(slot.slot).toBe("wednesday");
    expect(slot.date).toBe(NEXT_WED);
  });

  it("cutoff is exactly the right time", () => {
    // 1 second before Tuesday cutoff → Wednesday
    const almostCutoff = utc("2026-12-15T11:59:59Z");
    expect(getNextDeliverySlot(almostCutoff, DEFAULT_CUTOFFS).slot).toBe("wednesday");
  });

  it("returns cutoff datetime for the found slot", () => {
    const slot = getNextDeliverySlot(TUE_1159, DEFAULT_CUTOFFS);
    // Wednesday cutoff is Tuesday 12:00:00 UTC
    expect(slot.cutoff.toISOString()).toBe("2026-12-15T12:00:00.000Z");
  });
});
