"use client";

export const dynamic = "force-dynamic";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useCart } from "@/lib/shop/cart-context";
import { formatPesewas } from "@/lib/shop/money";
import { createClient } from "@/lib/supabase";

const DELIVERY_FEE = 5000; // GHS 50 — confirmed by zone lookup server-side

interface Zone { id: string; name: string; neighbourhoods: string[]; fee_pesewas: number; }

function CheckoutInner() {
  const searchParams = useSearchParams();
  const { items, count } = useCart();

  const [zones,         setZones]         = useState<Zone[]>([]);
  const [name,          setName]          = useState("");
  const [phone,         setPhone]         = useState("");
  const [email,         setEmail]         = useState("");
  const [address,       setAddress]       = useState("");
  const [neighbourhood, setNeighbourhood] = useState("");
  const [reminderOptIn, setReminderOptIn] = useState(true);
  const [channel,       setChannel]       = useState("email");
  const [terms,         setTerms]         = useState(false);
  const [submitting,    setSubmitting]    = useState(false);
  const [error,         setError]         = useState(searchParams.get("error") ? "Payment was not completed. Please try again." : "");
  const [isGuest,       setIsGuest]       = useState<boolean | null>(null);

  useEffect(() => {
    fetch("/api/shop/zones")
      .then(r => r.json())
      .then((data: Zone[]) => setZones(data ?? []));
  }, []);

  useEffect(() => {
    const sb = createClient();
    sb.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) { setIsGuest(true); return; }
      setIsGuest(false);
      const { data: profile } = await sb
        .from("users")
        .select("name, phone")
        .eq("id", user.id)
        .single();
      if (profile?.name)  setName(prev  => prev  || profile.name!);
      if (user.email)     setEmail(prev => prev  || user.email!);
      if (profile?.phone) setPhone(prev => prev  || profile.phone!);
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const subtotal   = items.reduce((acc, i) => acc + i.unitPricePesewas * i.quantity, 0);
  const total      = subtotal + DELIVERY_FEE;

  const allNeighbourhoods = Array.from(
    new Set(zones.flatMap(z => z.neighbourhoods))
  ).sort();

  if (count === 0) {
    return (
      <main className="mx-auto max-w-xl px-4 py-20 text-center">
        <p className="text-gray-400">Your cart is empty.</p>
        <Link href="/shop" className="mt-4 inline-block text-sm font-semibold" style={{ color: "#00b096" }}>
          ← Back to shop
        </Link>
      </main>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!terms) { setError("Please accept the terms to continue."); return; }
    setSubmitting(true);
    setError("");

    try {
      const res = await fetch("/api/shop/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: name,
          phone,
          email,
          address,
          neighbourhood,
          reminderOptIn,
          reminderChannel: channel,
          cartItems: items.map(i => ({
            type:        i.type,
            variantId:   i.variantId,
            bundleId:    i.bundleId,
            productName: i.productName,
            variantLabel: i.variantLabel,
            quantity:    i.quantity,
          })),
        }),
      });
      const data = await res.json() as { paystackUrl?: string; error?: string };
      if (!res.ok || !data.paystackUrl) {
        setError(data.error ?? "Something went wrong. Please try again.");
        setSubmitting(false);
        return;
      }
      window.location.href = data.paystackUrl;
    } catch {
      setError("Network error. Please check your connection and try again.");
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 md:px-12">
      <div className="mb-6">
        <p className="mb-1 text-xs text-gray-400">
          <Link href="/shop" className="hover:underline">Shop</Link> ›{" "}
          <Link href="/shop/cart" className="hover:underline">Cart</Link> › Checkout
        </p>
        <h1 className="text-2xl font-bold" style={{ color: "#0a2e30" }}>Checkout</h1>
      </div>

      {isGuest === true && (
        <div className="mb-6 flex items-center gap-3 rounded-2xl border border-teal-100 bg-teal-50 px-5 py-4">
          <span className="text-lg">👤</span>
          <div className="flex-1 text-sm text-teal-800">
            <span className="font-semibold">Have an account?</span>{" "}
            <Link href={`/login?redirect=/shop/checkout`} className="underline font-semibold" style={{ color: "#00b096" }}>
              Sign in
            </Link>{" "}
            to auto-fill your details and track your orders.
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="grid gap-8 lg:grid-cols-3">
          {/* ── Form ── */}
          <div className="space-y-6 lg:col-span-2">
            {/* Contact */}
            <section className="rounded-2xl border border-gray-100 bg-white p-5">
              <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-gray-400">Contact</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-semibold" style={{ color: "#0a2e30" }}>Full name</label>
                  <input required value={name} onChange={e => setName(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm outline-none focus:border-teal-400"
                    placeholder="Ama Mensah" />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-semibold" style={{ color: "#0a2e30" }}>Phone</label>
                  <input required type="tel" value={phone} onChange={e => setPhone(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm outline-none focus:border-teal-400"
                    placeholder="0244 000 000" />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-sm font-semibold" style={{ color: "#0a2e30" }}>Email</label>
                  <input required type="email" value={email} onChange={e => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm outline-none focus:border-teal-400"
                    placeholder="ama@example.com" />
                </div>
              </div>
            </section>

            {/* Delivery */}
            <section className="rounded-2xl border border-gray-100 bg-white p-5">
              <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-gray-400">Delivery address</h2>
              <div className="space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-semibold" style={{ color: "#0a2e30" }}>Street address</label>
                  <textarea required value={address} onChange={e => setAddress(e.target.value)}
                    rows={2}
                    className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm outline-none focus:border-teal-400 resize-none"
                    placeholder="House / apartment number and street" />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-semibold" style={{ color: "#0a2e30" }}>Neighbourhood</label>
                  <select required value={neighbourhood} onChange={e => setNeighbourhood(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-teal-400">
                    <option value="">Select neighbourhood…</option>
                    {allNeighbourhoods.map(n => <option key={n} value={n}>{n}</option>)}
                  </select>
                  <p className="mt-1 text-xs text-gray-400">We deliver across Greater Accra twice a week (Wed &amp; Sun).</p>
                </div>
              </div>
            </section>

            {/* Reminder */}
            <section className="rounded-2xl border border-gray-100 bg-white p-5">
              <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-gray-400">Reorder reminder</h2>
              <label className="flex cursor-pointer items-start gap-3">
                <input type="checkbox" checked={reminderOptIn} onChange={e => setReminderOptIn(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded" />
                <span className="text-sm text-gray-600">
                  Remind me when it&apos;s time to restock (~ 25 days after delivery)
                </span>
              </label>
              {reminderOptIn && (
                <div className="mt-3 flex gap-3">
                  {["email", "whatsapp"].map(c => (
                    <button key={c} type="button" onClick={() => setChannel(c)}
                      className="rounded-xl border px-4 py-1.5 text-xs font-semibold capitalize transition"
                      style={channel === c
                        ? { backgroundColor: "#0a2e30", borderColor: "#0a2e30", color: "white" }
                        : { borderColor: "rgba(0,0,0,.12)", color: "#555" }
                      }>
                      {c}
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* Terms */}
            <label className="flex cursor-pointer items-start gap-3">
              <input type="checkbox" checked={terms} onChange={e => setTerms(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded" required />
              <span className="text-sm text-gray-500">
                I agree to the{" "}
                <Link href="/terms" className="underline" style={{ color: "#00b096" }}>terms and conditions</Link>
              </span>
            </label>
          </div>

          {/* ── Summary ── */}
          <div className="space-y-4">
            <section className="rounded-2xl border border-gray-100 bg-white p-5 space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-gray-400">Order summary</h2>
              <div className="space-y-2">
                {items.map((item, i) => (
                  <div key={i} className="flex justify-between text-sm">
                    <span className="text-gray-600 leading-snug">
                      {item.productName} <span className="text-gray-400">×{item.quantity}</span>
                    </span>
                    <span className="font-semibold tabular-nums" style={{ color: "#0a2e30" }}>
                      {formatPesewas(item.unitPricePesewas * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="border-t border-gray-100 pt-3 space-y-2 text-sm">
                <div className="flex justify-between text-gray-500">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{formatPesewas(subtotal)}</span>
                </div>
                <div className="flex justify-between text-gray-500">
                  <span>Delivery</span>
                  <span className="tabular-nums">{formatPesewas(DELIVERY_FEE)}</span>
                </div>
                <div className="flex justify-between font-bold text-base pt-1 border-t border-gray-100" style={{ color: "#0a2e30" }}>
                  <span>Total</span>
                  <span className="tabular-nums">{formatPesewas(total)}</span>
                </div>
              </div>
            </section>

            {error && (
              <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !terms}
              className="w-full rounded-xl py-4 text-sm font-bold text-white transition disabled:opacity-50"
              style={{ backgroundColor: "#00b096" }}
            >
              {submitting ? "Redirecting to payment…" : `Pay ${formatPesewas(total)} →`}
            </button>

            <p className="text-center text-xs text-gray-400">
              Secure payment via Paystack. You will be redirected to complete payment.
            </p>

            <Link href="/shop/cart" className="block text-center text-sm text-gray-400 hover:text-gray-600 transition">
              ← Edit cart
            </Link>
          </div>
        </div>
      </form>
    </main>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="animate-pulse text-sm text-gray-400">Loading…</div>
      </div>
    }>
      <CheckoutInner />
    </Suspense>
  );
}
