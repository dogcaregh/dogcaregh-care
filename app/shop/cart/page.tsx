"use client";

import Image from "next/image";
import Link from "next/link";
import { useCart, lineKey } from "@/lib/shop/cart-context";
import { DeliveryCountdown } from "@/components/shop/storefront/delivery-countdown";
import { formatPesewas } from "@/lib/shop/money";

export default function CartPage() {
  const { items, updateQty, remove, count } = useCart();

  const subtotal = items.reduce((acc, i) => acc + i.unitPricePesewas * i.quantity, 0);

  if (count === 0) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-20 text-center md:px-12">
        <div className="mb-5 text-5xl">🛒</div>
        <h1 className="mb-3 text-xl font-bold" style={{ color: "#0a2e30" }}>Your cart is empty</h1>
        <p className="mb-6 text-gray-500">Add products to get started.</p>
        <Link
          href="/shop"
          className="inline-block rounded-2xl px-7 py-3 text-sm font-bold text-white transition hover:opacity-90"
          style={{ backgroundColor: "#00b096" }}
        >
          Browse the shop
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 md:px-12">
      <div className="mb-6">
        <p className="mb-1 text-xs text-gray-400">
          <Link href="/shop" className="hover:underline">Shop</Link> › Cart
        </p>
        <h1 className="text-2xl font-bold" style={{ color: "#0a2e30" }}>Your cart</h1>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Items */}
        <div className="lg:col-span-2 space-y-4">
          {items.map(item => {
            const key = lineKey(item);
            return (
              <div key={key} className="flex gap-4 rounded-2xl border border-gray-100 bg-white p-4">
                <div className="relative h-20 w-20 flex-shrink-0 overflow-hidden rounded-xl bg-gray-50">
                  {item.imageUrl ? (
                    <Image
                      src={item.imageUrl}
                      alt={item.productName}
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-2xl">
                      {item.type === "bundle" ? "📦" : "🐾"}
                    </div>
                  )}
                </div>
                <div className="flex flex-1 min-w-0 flex-col gap-1">
                  <p className="font-semibold text-sm" style={{ color: "#0a2e30" }}>{item.productName}</p>
                  <p className="text-xs text-gray-400">{item.variantLabel}</p>
                  {item.bundleItems && item.bundleItems.length > 0 && (
                    <ul className="mt-1 space-y-0.5">
                      {item.bundleItems.map((bi, i) => (
                        <li key={i} className="text-xs text-gray-400">
                          {bi.productName} · {bi.variantLabel} × {bi.quantity}
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="mt-2 flex items-center gap-3">
                    <div className="flex items-center rounded-lg border border-gray-200 overflow-hidden text-sm">
                      <button
                        onClick={() => updateQty(key, item.quantity - 1)}
                        className="flex h-8 w-8 items-center justify-center text-gray-500 hover:bg-gray-50"
                      >
                        −
                      </button>
                      <span className="w-8 text-center font-semibold">{item.quantity}</span>
                      <button
                        onClick={() => updateQty(key, item.quantity + 1)}
                        className="flex h-8 w-8 items-center justify-center text-gray-500 hover:bg-gray-50"
                      >
                        +
                      </button>
                    </div>
                    <button
                      onClick={() => remove(key)}
                      className="text-xs text-gray-400 hover:text-red-500 transition"
                    >
                      Remove
                    </button>
                  </div>
                </div>
                <div className="flex-shrink-0 text-right">
                  <p className="text-sm font-bold" style={{ color: "#0a2e30" }}>
                    {formatPesewas(item.unitPricePesewas * item.quantity)}
                  </p>
                  <p className="text-xs text-gray-400">{formatPesewas(item.unitPricePesewas)} each</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Summary */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-gray-100 bg-white p-5 space-y-3">
            <h2 className="font-bold" style={{ color: "#0a2e30" }}>Order summary</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal</span>
                <span>{formatPesewas(subtotal)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Delivery</span>
                <span className="text-xs text-gray-400">Calculated at checkout</span>
              </div>
              <div className="border-t border-gray-100 pt-2 flex justify-between font-bold" style={{ color: "#0a2e30" }}>
                <span>Estimated total</span>
                <span>{formatPesewas(subtotal)}</span>
              </div>
            </div>

            <Link
              href="/shop/checkout"
              className="block w-full rounded-xl py-3 text-center text-sm font-bold text-white transition hover:opacity-90"
              style={{ backgroundColor: "#00b096" }}
            >
              Proceed to checkout →
            </Link>
          </div>

          <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
            <p className="mb-1 text-xs font-semibold text-gray-500">Your delivery</p>
            <DeliveryCountdown compact className="text-sm text-gray-600" />
          </div>

          <Link
            href="/shop"
            className="block text-center text-sm text-gray-400 hover:text-gray-600 transition"
          >
            ← Continue shopping
          </Link>
        </div>
      </div>
    </main>
  );
}
