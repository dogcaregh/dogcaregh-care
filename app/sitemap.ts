import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";

const BASE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://dogcaregh.com";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const shopEnabled = process.env.NEXT_PUBLIC_SHOP_ENABLED === "true";

  const staticPages: MetadataRoute.Sitemap = [
    { url: BASE,                             changeFrequency: "weekly",  priority: 1.0 },
    { url: `${BASE}/search`,                 changeFrequency: "daily",   priority: 0.9 },
    { url: `${BASE}/how-it-works`,           changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/register/owner`,         changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE}/register/provider`,      changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE}/faq`,                    changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE}/about`,                  changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE}/contact`,                changeFrequency: "monthly", priority: 0.5 },
    { url: `${BASE}/terms`,                  changeFrequency: "yearly",  priority: 0.3 },
    { url: `${BASE}/privacy`,                changeFrequency: "yearly",  priority: 0.3 },
    ...(shopEnabled ? [
      { url: `${BASE}/shop`,         changeFrequency: "daily"   as const, priority: 0.9 },
      { url: `${BASE}/shop/planner`, changeFrequency: "monthly" as const, priority: 0.7 },
      { url: `${BASE}/shop/bundles`, changeFrequency: "weekly"  as const, priority: 0.7 },
    ] : []),
  ];

  let providerPages: MetadataRoute.Sitemap = [];
  let shopPages:    MetadataRoute.Sitemap = [];

  try {
    const sb = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    );

    const { data: providers } = await sb
      .from("providers")
      .select("id")
      .eq("active", true);

    providerPages = (providers ?? []).map(p => ({
      url: `${BASE}/provider/${p.id}`,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    }));

    if (shopEnabled) {
      const [{ data: products }, { data: categories }] = await Promise.all([
        sb.from("shop_products").select("slug").eq("status", "active"),
        sb.from("shop_categories").select("slug").eq("is_active", true),
      ]);
      shopPages = [
        ...(products ?? []).map((p: { slug: string }) => ({
          url: `${BASE}/shop/p/${p.slug}`,
          changeFrequency: "weekly" as const,
          priority: 0.7,
        })),
        ...(categories ?? []).map((c: { slug: string }) => ({
          url: `${BASE}/shop/c/${c.slug}`,
          changeFrequency: "weekly" as const,
          priority: 0.6,
        })),
      ];
    }
  } catch {
    // non-fatal — sitemap still returns static pages
  }

  return [...staticPages, ...providerPages, ...shopPages];
}
