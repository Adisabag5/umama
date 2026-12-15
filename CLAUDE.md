@AGENTS.md

# CLAUDE.md — Umama

Umama (אומאמא) is Adi's one-person home-food business: home-cooked food for Friday,
ordered during the week and picked up on Friday. This repo is its website: a public
menu and order page for clients, and later an admin page for running the business.

## Decisions (2026-12-14)

- **Stack:** Next.js (App Router, TypeScript, Tailwind v4) on **Vercel**; **Supabase**
  (Postgres + Auth) for data. pnpm.
- **Languages:** Hebrew (default, RTL) and English. Every page lives under `/he` or `/en`
  (`src/app/[lang]/`); `src/proxy.ts` sends paths without a locale to `/he`.
  Text comes from `src/i18n/dictionaries/{he,en}.json` — no hardcoded UI strings.
  Use logical CSS (`ms-`/`me-`/`ps-`/`pe-`, `start`/`end`), never `left`/`right`,
  so layouts flip correctly in RTL.
- **Ordering:** pickup only. An order is saved in Supabase, then WhatsApp opens to Adi's
  number with the order pre-typed (a `wa.me` link — no WhatsApp Business API in v1).
- **Prices are computed on the server.** Never trust a price or total sent by the browser.
  A price is copied onto the order item when the order is placed.

## Roadmap to launch (v1)

1. Setup — repo, Next.js, he/en + RTL, Supabase project, Vercel preview deploys. ✓
2. Look and feel — warm light + neutral dark tokens, one-screen menu mockup. ✓
3. Data model — `supabase/migrations/0001_init.sql`: dishes (in groups: mains / sides /
   salads & extras), menus (one per Friday: deadline, pickup slots, draft/open/closed),
   menu items (week price, portion limit), clients (unique by phone), orders + items. ✓
4. Public menu page — `getCurrentMenu()` in `src/lib/menu.ts`: the nearest open/closed
   menu, cached ~1 minute; open / orders-closed / no-menu states. ✓
5. Order flow — cart → form → `placeOrder` server action → `place_order()` in the
   database (0002) saves it atomically → WhatsApp button with the order typed out.
   Trap field + 3 orders/phone/hour. Tested end to end 2026-12-15. ✓
6. Minimal admin — `/admin`, Hebrew only (no locale), email + password sign-in
   (`@supabase/ssr`, one account, sign-ups off). Orders per Friday with statuses and
   a "what to cook" count; weekly menus (create as draft, copy last week's dishes,
   deadline, pickup times, open/close); dishes (add, edit, hide, delete if never
   ordered, photo upload). Adi checked every flow 2026-12-15. ✓
7. Launch — domain, privacy note, WhatsApp share preview image, real-phone testing.
   Vercel is not connected yet (env vars: all four from `.env.example`; mark
   `SUPABASE_SECRET_KEY` Sensitive; Production + Preview).

## Next up (pinned by Adi, 2026-12-15) ← start here

- [ ] **UX and design pass** — improve the client site and the admin page.
- [ ] **Real menu** — Adi's own dishes, prices and photos (Adi does this in the admin;
      then remove the sample dishes and the Wikimedia image hosts in `next.config.ts`).
- [ ] **Logo** — an Umama logo (the wordmark today is Fraunces italic text).
- [ ] **Shopping list from orders** — from a Friday's orders: the ingredients and amounts
      to buy, estimated product quantities and costs. Needs a recipes/ingredients data
      model (new migration): ask Adi before designing it.

After launch: client history, inventory, expenses and weekly profit.

## Database (Supabase)

- Tables and access rules live in `supabase/migrations/NNNN_*.sql`, applied in number
  order by pasting into Supabase → SQL Editor (no Supabase CLI). Never edit an applied
  migration; add a new numbered file. `supabase/seed/sample_menu.sql` is optional sample
  data (stock photos) for trying the site.
- Keep `src/lib/db-types.ts` in step with the tables.
- Money is integer **agorot** (₪45 = 4500) everywhere in the database.
- Public reads go through `publicSupabase()` (publishable key, limited by row-level
  security to active dishes and open/closed menus). Writes of orders/clients go through
  `adminSupabase()` (secret key, server-only). Never send the secret key to the browser.
- Orders are only ever saved through `place_order()` (it locks the menu, re-prices and
  checks limits); never insert into `orders` directly from app code.
- Admin access (0003): a signed-in user listed in `admins` may read and change every
  table through `serverSupabase()` (the user's own session; RLS checks `is_admin()`).
  Every admin page and action starts with `requireAdmin()`; the proxy also sends
  signed-out visitors to `/admin/login`. A dish can be deleted only if it was never ordered
  (it is taken off menus first); an ordered dish can only be hidden. Admin saves call `updateTag("menu")` so the public page updates now.
- Dish photos go to the public `dish-photos` storage bucket, shrunk in the browser to
  1600px JPEG before upload.
- A menu item can point at a hidden dish; always join `menu_items` to `dishes` so hidden
  dishes drop out.

## Working with Adi

Adi decides. Ask before adding dependencies, changing the data model or scope, or
anything hard to undo. Keep updates short and plain.

## Commands

```bash
pnpm dev      # dev server
pnpm build    # production build
pnpm lint     # eslint
```
