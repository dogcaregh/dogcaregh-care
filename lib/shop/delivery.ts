// All times are Africa/Accra (GMT+0, no DST).
// Since Accra is UTC+0, UTC timestamps equal Accra timestamps exactly.
// Use UTC date/time methods throughout — no timezone conversion needed.

import type { DeliveryCutoffRule, DeliverySlot } from "@/types/shop";

export type { DeliveryCutoffRule, DeliverySlot };

function startOfDayUTC(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

function addDays(d: Date, n: number): Date {
  return new Date(d.getTime() + n * 86_400_000);
}

function toISODate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/**
 * Returns the next available delivery slot from `now`.
 *
 * Rules (all times in Africa/Accra = UTC):
 *   - Cutoff judged strictly: now must be < cutoff (not ≤).
 *   - If the delivery date is in blackoutDates, that slot is skipped.
 *   - Searches up to 14 days ahead; throws if no slot found (bad settings).
 */
export function getNextDeliverySlot(
  now: Date,
  settings: DeliveryCutoffRule[],
  blackoutDates: string[] = [],
): DeliverySlot {
  const blackout = new Set(blackoutDates);

  for (let offset = 0; offset < 14; offset++) {
    const candidateDay = addDays(startOfDayUTC(now), offset);

    for (const rule of settings) {
      if (candidateDay.getUTCDay() !== rule.delivery_weekday) continue;

      const dateStr = toISODate(candidateDay);
      if (blackout.has(dateStr)) continue;

      // Days before delivery that the cutoff falls on.
      // e.g. Wednesday(3) cutoff Tuesday(2): 3-2=1 day before.
      // e.g. Sunday(0) cutoff Friday(5): 0-5=-5, +7=2 days before.
      let daysBefore = rule.delivery_weekday - rule.cutoff_weekday;
      if (daysBefore <= 0) daysBefore += 7;

      const cutoffDay = addDays(candidateDay, -daysBefore);
      const [hh, mm] = rule.cutoff_time.split(":").map(Number);
      const cutoff = new Date(
        Date.UTC(
          cutoffDay.getUTCFullYear(),
          cutoffDay.getUTCMonth(),
          cutoffDay.getUTCDate(),
          hh,
          mm,
          0,
        ),
      );

      if (now < cutoff) {
        return { date: dateStr, slot: rule.slot, cutoff };
      }
    }
  }

  throw new Error("No delivery slot found within 14 days — check delivery settings.");
}

/** Returns a human-readable countdown string, e.g. "2 days 4 hours". */
export function formatCutoffCountdown(now: Date, cutoff: Date): string {
  const ms = cutoff.getTime() - now.getTime();
  if (ms <= 0) return "closed";

  const totalMins = Math.floor(ms / 60_000);
  const days = Math.floor(totalMins / 1440);
  const hours = Math.floor((totalMins % 1440) / 60);
  const mins = totalMins % 60;

  if (days > 0) return `${days} day${days !== 1 ? "s" : ""} ${hours} hr${hours !== 1 ? "s" : ""}`;
  if (hours > 0) return `${hours} hr${hours !== 1 ? "s" : ""} ${mins} min${mins !== 1 ? "s" : ""}`;
  return `${mins} min${mins !== 1 ? "s" : ""}`;
}

/** Returns the slot's friendly delivery day string, e.g. "Wednesday, 18 Dec". */
export function formatDeliveryDate(isoDate: string): string {
  const d = new Date(isoDate + "T00:00:00Z");
  return d.toLocaleDateString("en-GH", {
    timeZone: "Africa/Accra",
    weekday: "long",
    day: "numeric",
    month: "short",
  });
}

/** Returns the cutoff as a friendly string, e.g. "Tuesday 12:00". */
export function formatCutoffTime(cutoff: Date): string {
  return cutoff.toLocaleDateString("en-GH", {
    timeZone: "Africa/Accra",
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export const DEFAULT_CUTOFFS: DeliveryCutoffRule[] = [
  { slot: "wednesday", delivery_weekday: 3, cutoff_weekday: 2, cutoff_time: "12:00" },
  { slot: "sunday",    delivery_weekday: 0, cutoff_weekday: 5, cutoff_time: "17:00" },
];
