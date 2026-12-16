# DogCareGH Shop — Phase 0 Integration Notes

*Generated: Dec 16, 2026 · Branch: feature/shop · Phase: 0 (read-only recon)*

---

## 1. Repo layout

| Fact | Detail |
|---|---|
| Router | **Next.js App Router** (`app/` at root — no `src/` prefix) |
| Next.js version | 14.2.35 |
| TypeScript | Yes (`tsconfig.json`, strict-ish) |
| Styling | **Tailwind CSS v3** + custom CSS vars. No component library (no shadcn, no Radix, no MUI) — all custom hand-rolled components. |
| State | No global state library. Auth state loaded per-page via Supabase client. |
| Testing | No test runner configured yet (no Jest/Vitest in `package.json`). Shop utilities will introduce the first tests. |

Exact folder layout (non-generated):

```
app/                 — Next.js App Router pages + API routes
  admin/             — Admin pages (all behind admin guard)
  api/               — Route handlers
  ...                — Storefront pages (search, book, dashboard, etc.)
components/          — Shared UI components (11 files, all custom)
lib/                 — Utility/helper modules
public/              — Static assets
supabase/            — SQL migration files (flat, no migrations/ subfolder)
docs/shop/           — This notes file + SHOP_PLAN.md
```

---

## 2. Styling system

| Token | Value | Used in |
|---|---|---|
| `brand.dark` (Tailwind) | `#0a2e30` | Backgrounds, admin nav, hero |
| `brand.accent` (Tailwind) | `#00b096` | CTAs, active states, highlights |
| `--background` (CSS var) | `#ffffff` | Page background |
| `--foreground` (CSS var) | `#0a2e30` | Body text |
| Email: pine | `#103d36` | Email header background |
| Email: teal | `#15a08f` | Email accent |
| Email: cream | `#fbf7ef` | Email body background |

**Fonts:** Geist Sans (`--font-geist-sans`) and Geist Mono (`--font-geist-mono`), both served from `app/fonts/` as local woff files. Applied in `app/layout.tsx` as CSS variables.

**Shop-specific accent:** The plan allows adding one shop-only token (e.g. a warm deep tone or soft gold) in a `components/shop/shop.css` scoped file — not in `app/globals.css`.

---

## 3. Auth and admin guard

### Session auth (all users)
- **Browser**: `createClient()` from `lib/supabase.ts` → `createBrowserClient()` from `@supabase/ssr`. Cookie-domain-aware via `lib/cookie-domain.ts`.
- **Server** (Server Components / Route Handlers): `createServerSupabaseClient()` from `lib/supabase-server.ts` → `createServerClient()` from `@supabase/ssr`.
- **Service role** (bypasses RLS): `serviceDb()` from `lib/require-admin.ts` → raw `createClient()` from `@supabase/supabase-js` with `SUPABASE_SERVICE_ROLE_KEY`.

### Admin check
- **Client-side guard** (used by all current admin pages): `useAdminGuard()` hook from `lib/use-admin-guard.ts`. Calls `GET /api/admin/check` on mount; redirects to `/` if not admin.
- **Server-side guard**: `requireAdmin()` from `lib/require-admin.ts`. Checks `users.role === 'admin'` via service-role client. Returns `{ ok, userId, email, db }`.
- Admin role is stored in the **`users` table, `role` column** (string `'admin'`). No separate admin table.

**Shop admin pages will use the same pattern**: `useAdminGuard()` hook + `<AdminNav />` on every page.

---

## 4. Supabase migrations

Existing migrations live in **`supabase/*.sql`** (flat directory, no timestamped `migrations/` subfolder). Files are named descriptively: `add_reviews.sql`, `fix_admin_rls_recursion.sql`, etc.

**Convention for shop migrations:** Create a new subfolder `supabase/migrations/` to match the plan spec, with files named `<timestamp>_shop_*.sql`. This keeps shop SQL separate and timestamped without touching existing files. Example: `supabase/migrations/20261216_shop_tables.sql`.

---

## 5. Paystack integration

| Concern | Detail |
|---|---|
| Secret env var | `PAYSTACK_SECRET_KEY` |
| Init route | `POST /api/payment/initialize` |
| Reference prefix | `dogcare_` for bookings (already established). **Shop will use `dcgshop_`** to distinguish. |
| Metadata key (booking) | `{ booking_id }` |
| Metadata key (shop) | `{ kind: "shop_order", order_id, order_ref }` |
| Verify route | `POST /api/payment/verify` |
| Webhook | `POST /api/payment/webhook` — single endpoint, shared with DogTrainerGH |
| Webhook branch logic | Line 27–29: skips `dogtrain_` references. Remaining logic is booking-only. |
| Idempotency | Both verify and webhook are idempotent (early-return if `status === 'paid'`). |
| Callback URL | `${NEXT_PUBLIC_SITE_URL}/payment/callback` (booking). Shop uses `/api/shop/verify`. |

**Webhook change in Phase 5:** Add one early branch **before** the existing `bookingId` extraction:

```ts
// In app/api/payment/webhook/route.ts
if (data.metadata?.kind === "shop_order") {
  return handleShopPayment(data, admin);  // from lib/shop/payments.ts
}
// existing booking logic follows, unchanged
```

This is the only change to the webhook file.

---

## 6. Resend / email templates

- Sender helper: `lib/dogCareEmail.js` — `renderDogCareEmail({ preheader, heading, intro, rows, total, buttonText, buttonUrl, footerNote })`.
- Returns full branded HTML. Used by passing the HTML to `resend.emails.send({ from, to, subject, html })`.
- Resend API key env var: `RESEND_API_KEY` (not in `.env.local` — present in Vercel production environment).
- From address: TBD from existing send config (check `lib/campaign-email.ts` or existing notification routes for exact `from` address in Phase 1).
- **Shop emails reuse `renderDogCareEmail()` unchanged.** No new email infrastructure.

---

## 7. Neighbourhoods list

- **`lib/geocode.ts`** exports:
  - `AREA_COORDS: Record<string, [lat, lon]>` — 70+ Accra areas with coordinates.
  - `ACCRA_AREAS` — the string array of area names (keys of `AREA_COORDS`).
- The checkout's neighbourhood selector will use `Object.keys(AREA_COORDS)` (same source), filtered by which zones are active in `shop_delivery_zones`.

---

## 8. Existing nav pattern (public site)

There is **no shared public navigation component**. Each public page renders its own inline nav. The homepage (`app/page.tsx`) has a nav built directly in the JSX at line 90–128: logo + auth buttons (Log In / Sign Up / My Dashboard / Sign Out).

**Implication for Phase 7 "Shop" nav link:** The homepage nav is the only one that needs a Shop link at launch (the booking pages and dashboards have their own minimal headers). The plan's "main navigation" touch point refers to this inline nav in `app/page.tsx`.

---

## 9. Environment variables

| Var | Present in | Used for |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Vercel + local | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Vercel + local | Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Vercel | Service-role DB access |
| `PAYSTACK_SECRET_KEY` | Vercel | Paystack API + webhook HMAC |
| `NEXT_PUBLIC_SITE_URL` | Vercel | Absolute URL base |
| `NOTIFICATIONS_WEBHOOK_SECRET` | Vercel | Internal webhook auth |
| `NEXT_PUBLIC_GA_ID` | Vercel | Google Analytics |
| `RESEND_API_KEY` | Vercel | Email sending |
| `BLOB_READ_WRITE_TOKEN` | `.env.local` + Vercel | Vercel Blob (feed-survey) |

**New var needed in Phase 1:** `NEXT_PUBLIC_SHOP_ENABLED` — add to Vercel with value `false`; set to `true` only at launch.

---

## 10. Exact file paths for this plan

Adjusted for the actual repo conventions (no `src/`):

| Plan path | Actual path |
|---|---|
| `app/shop/**` | `app/shop/**` ✓ |
| `app/admin/shop/**` | `app/admin/shop/**` ✓ |
| `app/api/shop/**` | `app/api/shop/**` ✓ |
| `components/shop/**` | `components/shop/**` ✓ |
| `lib/shop/**` | `lib/shop/**` ✓ |
| `types/shop.ts` | `types/shop.ts` ✓ (create `types/` dir) |
| `supabase/migrations/<ts>_shop_*.sql` | `supabase/migrations/<ts>_shop_*.sql` ✓ (create subfolder) |

---

## 11. Shared files to touch in later phases

| File | Phase | Reason | Change size |
|---|---|---|---|
| `components/admin-nav.tsx` | 2 | Add "Shop" group to the `LINKS` array and mobile dropdown. | ~10 lines added to LINKS array |
| `app/api/payment/webhook/route.ts` | 5 | Add one early branch for `metadata.kind === "shop_order"`. Booking logic untouched. | ~5 lines |
| `app/page.tsx` | 7 | Add "Book care / Shop" dual-CTA in the hero; add "Shop" to the inline nav. Flag-gated. | ~20 lines |
| `app/sitemap.ts` | 7 | Add `/shop`, `/shop/planner`, category and product URLs. | ~20 lines |

No other shared files need changes. Any addition beyond this list needs a stop-and-ask.

---

## 12. Open questions (from plan p. 19)

These do not block Phases 0–4. Answers needed before Phase 5 (checkout):

1. **Delivery fees:** flat Accra-wide fee or per-zone fees? Free-delivery threshold (e.g. orders over GHS X)?
2. **Planner bundle discount %:** what % off the sum of items?
3. **Launch food range:** brands, bag sizes, supplier cost and selling price for each SKU.
4. **Reminder timing:** 25 days post-delivery confirmed, or different lead time?
5. **WhatsApp/SMS provider:** email is live at launch; which provider for WhatsApp/SMS reminders later?
6. **Paystack account:** same account (888 Capital City Ventures) or new DogCare Givers Hub Ltd. account?
7. **Cancellation/refund policy wording:** before cutoff vs. after cutoff.
8. **Terms & Privacy Policy:** update needed; confirm with Akosua Brefowaa Okyere-Keelson Esq.

---

## 13. Additional findings

- **No test runner yet.** `package.json` has no Jest or Vitest. Phase 1 will add Vitest for `lib/shop/delivery.ts` and `lib/shop/planner.ts` unit tests (the plan requires them). This adds `vitest` as a dev dependency — the only new dependency without existing code impact.
- **`lib/dogCareEmail.js` is `.js`, not `.ts`.** Shop email functions that call it should use the same pattern (import the function, pass branded args). No change needed to the file itself.
- **Vercel Blob is available.** `BLOB_READ_WRITE_TOKEN` is in `.env.local`. The `shop-media` Supabase Storage bucket (for product images) is preferred per plan — Supabase Storage handles images natively with the existing client setup.
- **`lib/constants.ts` exists** — worth checking in Phase 1 for any existing constants (like the `PAYSTACK_SECRET_KEY` reference or Resend sender) before adding shop constants.
- **`middleware.ts`** handles cookie-domain migration and Supabase auth refresh. Shop routes under `/shop/**` will pass through it automatically with no changes — middleware matcher already covers all non-static paths.
- **`app/robots.ts`** is not present (only `robots.txt` via `app/robots.ts` would be — the file doesn't exist). Sitemap is at `app/sitemap.ts`. Both are fine; shop routes will be added to sitemap in Phase 7.

---

*Phase 0 complete. Zero files modified. Awaiting "Continue with Phase 1." to begin Foundation.*
