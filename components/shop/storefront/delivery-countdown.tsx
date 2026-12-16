"use client";

import { useEffect, useState } from "react";
import {
  formatCutoffCountdown,
  formatDeliveryDate,
  formatCutoffTime,
} from "@/lib/shop/delivery";

interface SlotData {
  date: string;
  slot: string;
  cutoff: string;
}

interface Props {
  compact?: boolean;
  className?: string;
}

export function DeliveryCountdown({ compact = false, className = "" }: Props) {
  const [slot, setSlot] = useState<SlotData | null>(null);
  const [countdown, setCountdown] = useState("");

  useEffect(() => {
    fetch("/api/shop/delivery-slot")
      .then(r => r.ok ? r.json() : null)
      .then((data: SlotData | null) => { if (data) setSlot(data); });
  }, []);

  useEffect(() => {
    if (!slot) return;
    const cutoff = new Date(slot.cutoff);
    const tick = () => setCountdown(formatCutoffCountdown(new Date(), cutoff));
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, [slot]);

  if (!slot) return null;

  const cutoffDate = new Date(slot.cutoff);
  const deliveryDay = formatDeliveryDate(slot.date);
  const cutoffStr = formatCutoffTime(cutoffDate);

  if (compact) {
    return (
      <span className={className}>
        {countdown && countdown !== "closed" ? (
          <>Order in <strong>{countdown}</strong> for {deliveryDay} delivery</>
        ) : (
          <>Next delivery: {deliveryDay}</>
        )}
      </span>
    );
  }

  return (
    <div className={`flex flex-col items-center gap-1 ${className}`}>
      <div className="text-sm font-semibold text-white">
        {countdown && countdown !== "closed" ? (
          <>Order in <span style={{ color: "#00b096" }}>{countdown}</span> for {deliveryDay} delivery</>
        ) : (
          <>Next delivery: <span style={{ color: "#00b096" }}>{deliveryDay}</span></>
        )}
      </div>
      <div className="text-xs text-white/50">
        Cutoff: {cutoffStr} · Wed &amp; Sun delivery across Accra
      </div>
    </div>
  );
}
