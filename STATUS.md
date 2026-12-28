# STATUS — Umama

<!-- One screen, always current. Replace old text; don't append history (git keeps it).
     Read at the start of every session; update at the end of any session that changed something. -->

- **State:** active
- **Stage:** milestone 7 (launch) is next; milestones 1–6 done. The React + Next standard
  is merged and Vercel deploys `main`. See "Next up" in CLAUDE.md.
- **Last updated:** 2026-12-28

## Where I stopped

Order safety (merged 2026-12-23): a retried order is saved once, orders are
limited per internet connection, an order never renames a client, and next week's menu
shows once this week's closes. Migrations 0004 and 0005 are applied
(checked by Adi 2026-12-23). The ops agent's MCP server is parked
in `~/DEV/umama-parked/mcp-server-2026-12-21/` (its README says how to bring it back).

Admin speed (merged 2026-12-24): the admin reads through TanStack Query, so pages already
opened show at once. Tested against a fake Supabase only; the live site hasn't been checked.

Code guide (merged 2026-12-24): every feature has one folder per page in the agreed shape,
enforced by lint; the admin's saves go through TanStack Query; the backend has one file per
operation. Admin forms keep what was typed after a refused, lost or partly saved answer,
also when the page is left during the save. Not yet tried on the live site.

Save feedback (2026-12-27): only the form that sent a save says it was
saved. Before, another open form could say so too, when its own refresh failed.

Ordering fixes (2026-12-28, found by a test with ten customers in three browsers; in a PR):
the cart survives a reload, a refused order updates itself and keeps what was typed, a price
change is shown before the order is saved, people sharing a connection aren't blocked, and
the orders page refreshes itself.

## Next step

**Apply migration 0006 in Supabase before merging the ordering fixes**: the new site's orders
fail without it.

Adi's order (2026-12-23): 1. finish the real menu, 2. finish the MCP server, 3. decide where
to host. Details: "Next up" in CLAUDE.md. Also place a test order on the live site, now that
order safety is merged.

Pinned for later (Adi, 2026-12-24): adding a dish again after a lost answer can create it twice.
Plan first, needs a migration: `~/DEV/umama-parked/duplicate-dish.md`.

## Needs Adi

- Where to host: Vercel Pro or an own small server (Vercel's free plan is non-commercial).
- Try the admin on the live site: sign in, save a dish with a
  photo, save a menu, change an order's status.
- Should the public order form use TanStack Query too? It adds JavaScript for every client;
  left as it is.
- Save a menu and its dishes in one transaction? Needs a database migration.
- Where React contexts live: a `context/` folder in the feature, or `components/` as now.
- A bot check on the order form (e.g. Vercel BotID): the limits slow a script down, they
  don't stop one that uses many connections.
- A separate test Supabase project, for safe Vercel Preview deploys and admin sign-in
  e2e tests (CA-13). Until then, don't give Vercel Preview the production keys.
- Recipes/ingredients data model for the shopping list (blocks the shopping list).
- Choose a domain (launch).

## Links

- Repo: https://github.com/Adisabag5/umama
- Deployed: Vercel, project `umama` (from `main`)
- Details: CLAUDE.md
