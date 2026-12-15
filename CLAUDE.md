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

1. Setup — repo, Next.js, he/en + RTL, Supabase project, Vercel preview deploys. ← now
2. Look and feel — name, colors, fonts, mobile-first.
3. Data model — dishes (each in one group: main dishes / on the side / salads & extras,
   shown in that order), weekly menus (Friday date, order deadline, pickup times), clients
   (unique by phone), orders + order items.
4. Public menu page — this week's menu from Supabase.
5. Order flow — cart → form → server saves order → WhatsApp opens. Spam guard.
6. Minimal admin — Adi signs in; edit dishes/menus; this week's orders with statuses.
7. Launch — domain, privacy note, WhatsApp share preview image, real-phone testing.

After launch: client history, Friday prep list, shopping list from recipes, inventory,
expenses and weekly profit.

## Working with Adi

Adi decides. Ask before adding dependencies, changing the data model or scope, or
anything hard to undo. Keep updates short and plain.

## Commands

```bash
pnpm dev      # dev server
pnpm build    # production build
pnpm lint     # eslint
```
