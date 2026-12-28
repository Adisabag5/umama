@AGENTS.md

# CLAUDE.md — Umama

Umama (אומאמא) is Adi's one-person home-food business: home-cooked food for Friday,
ordered during the week and picked up on Friday. This repo is its website: a public
menu and order page for clients, and an admin page for running the business.

## Standard

@~/DEV/claude/conventions/react-next.md

How the code is designed (components, business logic, forms, sharing, backend layers, folders,
async): Adi's code guide, `~/DEV/claude/conventions/code-guide.md`, the source of truth since
2026-12-24. The standard above loads it. Umama was the first project built to it, so its code
is also the worked example. Plan, write and review by it.

capabilities: accounts, persistent_data, client_sync (admin only), i18n, rtl, production
(not: external_effects — WhatsApp is a `wa.me` link the client opens; the app sends
nothing itself; not: webhooks)

## Choices

- Import-boundary lint: eslint-plugin-boundaries (`eslint.config.mjs`), plus `import/no-cycle`,
  no `../` imports (`@/` across folders), and no Node modules in `core/`; all source
  extensions. `src/testing/lint-rules.test.ts` proves each forbidden import fails (U-16)
- Headless UI: (not chosen yet)
- Sign-in: Supabase Auth (email + password, `@supabase/ssr`)
- Admin data in the browser: TanStack Query (chosen by Adi 2026-12-22, so that moving
  between admin pages is instant). The public site doesn't use it: its menu is prebuilt.

## Exceptions

Each: rule, reason, date. "Needs Adi" ones are also in `STATUS.md`.

- **UI-10, UI-5 (admin):** the admin is Hebrew only (decided 2026-12-15), so its labels
  are written in the components; the shared labels and every error text live in
  `src/i18n/admin-he.ts`. A dictionary comes if the admin ever needs a second
  language (2026-12-21).
- **DA-4:** `next.config.ts` reads `NEXT_PUBLIC_SUPABASE_URL` itself (image host for dish
  photos): it loads before the app and can't import `server/env.ts` (2026-12-21).
- **CA-13 — Needs Adi:** there is one Supabase project (production). CI no longer uses
  it: builds and browser tests run on a throwaway stack (`supabase/test-db/stack.sh`,
  Postgres + PostgREST from the migrations), and CI is given no Supabase settings.
  Vercel Preview still has no safe database: don't give it the production settings; it
  needs a separate test Supabase project (2026-12-21).
- **§7 e2e:** `pnpm e2e` runs only against a database carrying the test marker
  (`e2e/check-test-database.mjs`), never `.env.local`. The throwaway stack has no Supabase
  Auth or Storage, so journeys that sign in (the admin) or upload wait for a test
  Supabase project; signed-out pages, the public menu and ordering can be tested now
  (2026-12-21).
- **CA-6:** no backup has been restored and checked yet. Do it before launch (2026-12-21).
- **CA-3:** no shared-store rate limits. Sign-in relies on Supabase Auth's own limits;
  orders are limited in the database by `place_order()`: per hour, 3 per phone and
  30 orders / 200 portions per internet connection (0006; phones on one mobile network can
  share a connection). There is no bot check, so a
  script using many connections can still place fake orders (2026-12-22).
- **DA-10:** saving a menu (menu row, then its dishes), deleting a dish (off menus, then
  the dish) and copying last week's dishes are separate writes, not one transaction.
  Fixing it needs database functions (a new migration; ask Adi). Until then each step is
  checked and nothing fails silently: every read a write depends on happens first; a
  failed copy deletes the new menu again (or, if that fails too, the editor says the
  dishes weren't copied); a menu save adds the chosen dishes before removing dropped
  ones, and refreshes the caches whenever the menu row saved (2026-12-21).
- **DA-5:** admin lists (one Friday's orders, all dishes, all menus in the Friday picker)
  have no pagination: a one-person business has tens of rows (2026-12-21).
- **CA-11 (edit pages):** opening `/admin/menus/<id>` or `/admin/dishes/<id>` directly
  renders the frame on the server and reads the form's data from the browser. The panel
  layout does the first load and doesn't know which page it wraps (2026-12-22).
- **UI-15, UI-12:** the order form is a hand-built full-screen sheet (no Escape, focus is
  not returned on close) until the headless UI library is chosen (2026-12-21).
- **UI-1:** admin forms submit with `onSubmit` and TanStack Query's `useMutation`, not the
  form's `action`: Adi chose TanStack Query as the default for APIs and async work, and a
  failed connection must keep the form. They need JavaScript. Sign-in and the public order
  form stay on `useActionState` (2026-12-24).
- **CA-1:** the Supabase session cookie is readable by browser code, because the admin's
  photo upload uses the browser client (`src/browser/supabase/`) (2026-12-21).
- **UI-4, CA-15, CA-16:** the admin has an `error.tsx` with retry (a failed read
  throws, see `server/supabase/read.ts`); the public pages have no `error.tsx` /
  `global-error.tsx` yet, and there is no error tracking and no performance baseline
  yet. Before launch (2026-12-21).

## Decisions (2026-12-14)

- **Stack:** Next.js (App Router, TypeScript, Tailwind v4) on **Vercel**; **Supabase**
  (Postgres + Auth) for data. pnpm. Node 24 (`.nvmrc`).
- **Languages:** Hebrew (default, RTL) and English. Every client page lives under `/he` or
  `/en` (`src/app/[lang]/`); `src/proxy.ts` sends paths without a locale to `/he`.
  Text: `src/i18n/dictionaries/{he,en}.json`.
- **Ordering:** pickup only. An order is saved in Supabase, then WhatsApp opens to Adi's
  number with the order pre-typed (a `wa.me` link — no WhatsApp Business API in v1).
  The message holds only the order number and the dishes, because it travels in a URL;
  name, phone, notes and pickup time are read in the admin (decided 2026-12-21).
- **Prices:** `place_order()` in the database prices every order. The browser sends dish ids,
  quantities and the total the client saw, which is only compared: if a price changed, nothing
  is saved until the client sends the new total (0006). A price is copied onto the order item when the order is placed.

## Code map

- `src/app/` — routes only. `[lang]/` the public menu; `admin/` the admin (its own root
  layout, Hebrew, no locale; `(panel)/` the signed-in pages).
- `src/features/` — one folder per page, in the shape of Adi's code guide (2026-12-24):
  `menu` (the public page), `admin-login`, `admin-panel` (the frame and sign-out),
  `admin-orders`, `admin-menu-list`, `admin-menu-editor`, `admin-dish-list`,
  `admin-dish-editor`. In each: `<feature>-page.tsx` (or `-layout.tsx`) arranges;
  `components/`; `forms/` (a form beside its hook); `hooks/` (state, reads and saves);
  `utils/`; `actions.ts` (Server Actions). `app/` imports only the page or layout. Lint
  (`eslint.features.mjs`) and `src/testing/feature-folders.test.ts` enforce it.
- `src/app/api/admin/` — the admin's reads for the browser (GET only), each through
  `respondToAdmin()` (`server/admin/respond.ts`).
- `src/server/` — `env.ts` (settings, checked with Zod; the secret key only when the admin
  client needs it and at server start, never at build), `supabase/` (clients and the
  proxy's session refresh), `menu/current-menu.ts` (`getCurrentMenu()`, cached ~1 minute,
  tag `menu`), `orders/place-order.ts`, `admin/` (`requireAdmin()`; `menus/` and
  `dishes/` have one file per operation — `save-menu.ts` — over `queries.ts`, the database
  calls; `orders.ts`). A query throws `DatabaseError`; the operation says what that means
  (`orFail` / `worked` in `or-fail.ts`).
- `src/browser/supabase/` — the browser client (dish photo upload). `admin-api.ts` — calls
  `/api/admin` and checks each answer's shape (`core/schemas/admin-views.ts`).
- `src/components/ui/` — elements that know nothing about Umama: `form/` (every form's
  fields, `useFormDraft` for the typed values, `useFormErrors`), buttons. `components/` —
  shared by the admin: `useAdminMutation` (one save), `useAdminForm` (a form on top of it),
  `EditorFrame` (an edit page, hidden while a save can't be read back).
- `src/core/` — types, Zod schemas (`schemas/`), the cart's rules (`cart.ts`), prices, phone
  numbers, Israel time, the WhatsApp message, the order summary, a new menu (`new-menu.ts`),
  what may happen to a saved one (`menu-rules.ts`).
- `src/i18n/`, `src/styles/` (`tokens.css`, `globals.css`, `fonts.ts`),
  `src/testing/` (the fake Supabase for tests), `e2e/` (Playwright).

## Roadmap to launch (v1)

1. Setup — repo, Next.js, he/en + RTL, Supabase project, Vercel preview deploys. ✓
2. Look and feel — warm light + neutral dark tokens, one-screen menu mockup. ✓
3. Data model — `supabase/migrations/0001_init.sql`: dishes (in groups: mains / sides /
   salads & extras), menus (one per Friday: deadline, pickup slots, draft/open/closed),
   menu items (week price, portion limit), clients (unique by phone), orders + items. ✓
4. Public menu page — `getCurrentMenu()`: the nearest menu that takes orders, else the
   nearest one shown as closed; open / orders-closed / no-menu states. ✓
5. Order flow — cart → form → `placeOrder` server action → `place_order()` in the
   database (0002) saves it atomically → WhatsApp button with the order typed out.
   Trap field + hourly limits per phone and per connection. Tested end to end 2026-12-15. ✓
6. Minimal admin — `/admin`, Hebrew only (no locale), email + password sign-in
   (one account, sign-ups off). Orders per Friday with statuses and a "what to cook"
   count; weekly menus (create as draft, copy last week's dishes, deadline, pickup times,
   open/close); dishes (add, edit, hide, delete if never ordered, photo upload). Adi
   checked every flow 2026-12-15. ✓
7. Launch — domain, privacy note, WhatsApp share preview image, real-phone testing.
   Vercel deploys `main` (env vars: all four from `.env.example`; mark
   `SUPABASE_SECRET_KEY` Sensitive; Production only until CA-13 above is settled).

## Next up (pinned by Adi, 2026-12-23) ← start here

- [ ] **1. Finish the real menu** — Adi's own dishes, prices and photos (Adi does this in the admin;
      then remove the sample dishes and the Wikimedia image hosts in `next.config.ts`).
- [ ] **2. Finish the MCP server** (the ops agent) — started, then parked outside the repo in
      `~/DEV/umama-parked/mcp-server-2026-12-21/`; its README says how to bring it back.
      It needs its own top-level folder: ask Adi before adding it.
- [ ] **3. Decide where to host** — Vercel or an own small server (Hostinger or similar),
      by cost and by how many clients. Vercel's free plan is for non-commercial use only.

Then:

- [ ] **UX and design pass** — improve the client site and the admin page.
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
- Keep `src/core/db-types.ts` in step with the tables.
- Money is integer **agorot** (₪45 = 4500) everywhere in the database.
- Public reads go through `publicSupabase()` (publishable key, limited by row-level
  security to active dishes and open/closed menus). Orders are saved through
  `adminSupabase()` (secret key, server only).
- Orders are only ever saved through `place_order()` (it locks the menu, re-prices and
  checks limits); never insert into `orders` directly from app code.
- **Retries save one order** (0005): the form sends a `requestId`
  (`browser/order-attempt.ts`, kept in the tab until the order is confirmed, so it
  survives a reload). `place_order()` answers a known id with the saved order, and
  `changed: true` if the retry asked for something else (the confirmation says so).
- **The cart** (2026-12-28) is kept in the browser tab, for one menu (`browser/saved-cart.ts`),
  so a reload or a language switch keeps it. When an order is refused because the menu changed
  (`menuWasOutdated()`), the action calls `updateTag("menu")`: the answer brings the new menu,
  and the open form shows what can still be ordered (`availableCart()`). Use `updateTag`, not
  `revalidateTag("menu", "max")`, which could keep an old "1 left" for a minute.
- **Fake orders** (0005): `server/orders/visitor.ts` sends a keyed hash of the
  connection's address (never the address); `order_visitors` keeps it for about a day.
- **Client names** (0005): an order never renames an existing client. The name typed on
  an order is `orders.client_name`, which the admin shows.
- Restoring a cancelled order is checked by the database (0004, a trigger on
  `orders.status`): it takes the same menu lock as `place_order()` and refuses with
  `sold_out` if the order's portions were taken meanwhile.
- **Database tests** (`pnpm test:db`, needs Docker): `supabase/test-db/` builds a
  throwaway local Postgres from `supabase-stubs.sql` (the few Supabase pieces the
  migrations use) plus every migration, loads `fixture.sql`, and runs each test in
  `tests/` (`.sql`: raise to fail; `.sh`: for races between two sessions). It never
  touches Supabase. Add a test there for every rule the database enforces.
- Admin access (0003): a signed-in user listed in `admins` may read and change every
  table through `serverSupabase()` (the user's own session; RLS checks `is_admin()`).
  The panel layout and every admin action call `requireAdmin()` first (an action before
  reading the form); every read endpoint calls `checkAdmin()`. Each passes the verified
  client (`AdminSupabase`) to the `server/admin` read or write, which can't be called
  without one — one check per request. The proxy
  also sends signed-out visitors to `/admin/login`. A dish can be deleted only if it was
  never ordered (it is taken off menus first); an ordered dish can only be hidden. Admin
  saves call `updateTag("menu")` so the public page updates now; the admin's own pages
  refresh through `useAdminMutation()`.
- **Admin data in the browser** (CA-11, 2026-12-22): keys, addresses and allowed staleness
  are in `core/admin-queries.ts`. On the first load the panel layout checks the sign-in and
  fills the cache with the three sections (`server/admin/first-load.ts`; the proxy hands it
  the Friday in `/admin?menu=`, since a layout can't read the address). After that a page shows its kept copy at once,
  and asks the server only if that copy is over a minute old (dishes: five minutes), also
  when you come back to the tab. The orders page also asks every minute while it is on screen. If
  that fails, the page says it may be out of date. Edit forms are never refreshed while
  open and are kept 30 seconds after leaving, so a form doesn't start from old values.
  Send every admin save through `useAdminMutation()` (on `useAdminSave()`): it refreshes what is kept, and if an edit form
  can't be read back after a save it shows an error with a retry and
  hides the form, which would hold the old values; what was typed since the save is kept. Only the
  form that sent the save says "saved, but not reloaded" (`useEditingSession()`, filled by
  `EditorFrame`); any other says only that it couldn't load (2026-12-27). The
  same goes for a form whose page was left during a save: it shows again once it is read again. A saved order status is written into the kept orders
  first (`keepOrderStatus`), so the totals stay right even if the refresh fails. `/api` is outside
  the proxy, so `respondToAdmin()` is each endpoint's own gate. The cache is in memory
  only (never in storage: it holds clients' phones); signing out, or a read answered with
  "signed out", loads the sign-in page from scratch, which drops it.
- In a page under `[id]`, read `params`, not `useParams()`: Next keeps left pages mounted,
  and `useParams()` there returns the current page's id.
- Dish photos go to the public `dish-photos` storage bucket, shrunk in the browser to
  1600px JPEG before upload. The server accepts a photo only if `dishPhotoName()`
  (`core/dish-photo.ts`) says it is one file at the top of this project's bucket, or —
  for an existing dish — it is the outside photo the stored dish already has (U-04).
  Uploads (`browser/supabase/dish-photos.ts`) are numbered: a replaced, removed or
  abandoned upload is ignored and its file deleted (best effort), and the dish can't be
  saved while one runs (U-09). Files can still be left unused (a photo uploaded and the
  form closed without saving, or a failed cleanup); they are public and harmless, and a
  cleanup of files no dish points at can be done by hand in Supabase Storage.
- **Logs** (CA-14, U-10): only through `logFailure(operation, error, code?)` in
  `server/log.ts` — one JSON line with the operation and an error code. Never
  `console.*` elsewhere, never a provider message or exception (they can quote a
  client's name, phone or notes). Thrown read errors name only the operation.
- **Admin forms** (U-08): actions return `fieldErrors` keyed by the form's input names
  (`invalid(..., inputName)`; nested menu dishes become `price_<id>` / `limit_<id>`), and
  nothing that was typed: that stays in the browser (`useFormDraft`) until it is saved,
  and so does every value that was sent. A form that creates something is locked while it saves.
  A form's hook builds on `useAdminForm()`; `useFormErrors` puts the error text under its
  field linked by `aria-describedby`, `aria-invalid`, focus on the first invalid field.
- **No answer to a save** (2026-12-24): when the connection drops, the page and what was
  typed stay, and it says nobody knows whether it was saved. Nothing is sent again by
  itself (`networkMode: "always"`, no retry). Sign-in is public, so it gets a code only and keeps the email in the browser.
- **Failed reads are never empty data** (U-02): admin reads go through `rowsOf` /
  `rowOrNull` / `countOf` (`server/supabase/read.ts`), which log and throw; the
  endpoint answers 503 and the page shows its error screen instead of a list or editor
  missing rows. A write that depends
  on a read (delete a dish or menu, create a menu) stops if that read fails.
- A menu item can point at a hidden dish; always join `menu_items` to `dishes` so hidden
  dishes drop out.

## How work arrives (same process as Pulse, set up 2026-12-21)

Issues are the task queue. **Adi decides what the tasks are** — don't file issues from your
own reading of what could be done.

```
Adi opens an issue  →  branch <type>/<issue-number>-<slug>  →  PR with "Closes #<n>"
```

- Issue forms: **Task** (outcome, acceptance checks, out of scope → `ready`) and **Idea**
  (→ `needs-spec`). Labels: `ready`, `needs-spec`, `blocked`, `needs-adi`.
- `main` is protected: a PR is required and CI (`check`; `e2e` is skipped until the test
  Supabase project exists) must pass. Review threads must be resolved before merge. No
  approval is required (GitHub forbids approving your own PR, and Adi is the only human
  here). Never push to `main` directly.
- **Never merge a PR.** Opening it and getting CI green is where the work stops; Adi merges.
- The PR follows `.github/pull_request_template.md`: what changed, why, what was actually
  run (not "tested locally"), and what deserves a reviewer's attention.

## Commands

```bash
pnpm dev        # dev server
pnpm check      # lint + format:check + typecheck + test + build (run before "done")
pnpm test       # Vitest (Supabase is faked; the network is blocked)
pnpm format     # Prettier
pnpm test:db    # database tests on a throwaway local Postgres (Docker)
pnpm e2e        # Playwright — only against a marked test database, e.g.:
                # eval "$(supabase/test-db/stack.sh up | sed 's/^/export /')" && pnpm e2e
```
