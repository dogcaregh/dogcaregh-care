import { notFound } from "next/navigation";
import { CartProvider } from "@/lib/shop/cart-context";
import { ShopNav } from "@/components/shop/storefront/shop-nav";

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  if (process.env.NEXT_PUBLIC_SHOP_ENABLED !== "true") notFound();

  return (
    <CartProvider>
      <div className="min-h-screen bg-white">
        <ShopNav />
        {children}
      </div>
    </CartProvider>
  );
}
