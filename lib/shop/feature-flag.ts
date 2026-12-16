// Gate all shop UI behind NEXT_PUBLIC_SHOP_ENABLED.
// Default false — set to "true" in Vercel env at launch.

export const SHOP_ENABLED =
  process.env.NEXT_PUBLIC_SHOP_ENABLED === "true";
