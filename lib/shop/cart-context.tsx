"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";
import type { CartLineItem } from "@/types/shop";

interface CartContextValue {
  items: CartLineItem[];
  count: number;
  add: (item: CartLineItem) => void;
  remove: (key: string) => void;
  updateQty: (key: string, qty: number) => void;
  clear: () => void;
}

function lineKey(item: CartLineItem): string {
  return item.type === "bundle" ? `bundle:${item.bundleId}` : `variant:${item.variantId}`;
}

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "dcg_shop_cart";

function loadCart(): CartLineItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveCart(items: CartLineItem[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {}
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartLineItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setItems(loadCart());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) saveCart(items);
  }, [items, hydrated]);

  const add = useCallback((item: CartLineItem) => {
    setItems(prev => {
      const key = lineKey(item);
      const existing = prev.find(i => lineKey(i) === key);
      if (existing) {
        return prev.map(i =>
          lineKey(i) === key ? { ...i, quantity: i.quantity + item.quantity } : i
        );
      }
      return [...prev, item];
    });
  }, []);

  const remove = useCallback((key: string) => {
    setItems(prev => prev.filter(i => lineKey(i) !== key));
  }, []);

  const updateQty = useCallback((key: string, qty: number) => {
    if (qty <= 0) {
      setItems(prev => prev.filter(i => lineKey(i) !== key));
    } else {
      setItems(prev => prev.map(i => lineKey(i) === key ? { ...i, quantity: qty } : i));
    }
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const count = items.reduce((acc, i) => acc + i.quantity, 0);

  return (
    <CartContext.Provider value={{ items, count, add, remove, updateQty, clear }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}

export { lineKey };
