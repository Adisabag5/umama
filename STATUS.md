# STATUS — Umama

<!-- One screen, always current. Replace old text; don't append history (git keeps it).
     Read at the start of every session; update at the end of any session that changed something. -->

- **State:** active
- **Stage:** milestone 7 (launch) is next; milestones 1–6 done. The React + Next standard
  is merged and Vercel deploys `main`. See "Next up" in CLAUDE.md.
- **Last updated:** 2026-12-23

## Where I stopped

Order safety (merged 2026-12-23): a retried order is saved once, orders are
limited per internet connection, an order never renames a client, and next week's menu
shows once this week's closes. Needs migration 0005. The ops agent's MCP server is parked
in `~/DEV/umama-parked/mcp-server-2026-12-21/` (its README says how to bring it back).

Admin speed (branch `perf/admin-query-cache`, not merged, 2026-12-22): the admin reads
through TanStack Query, so pages already opened show at once. Tested against a fake
Supabase only; the live site hasn't been checked.

## Next step

Adi's order (2026-12-23): 1. finish the real menu, 2. finish the MCP server, 3. decide where
to host. Details: "Next up" in CLAUDE.md. Also place a test order on the live site, now that
order safety is merged.

## Needs Adi

- **Check that migrations 0004 and 0005 were run** in Supabase → SQL Editor, in that order
  (`0005_safer_orders.sql` is merged: ordering and the admin's orders page fail without it).
- Where to host: Vercel Pro or an own small server (Vercel's free plan is non-commercial).
- Review the admin speed PR, then check it on the live site.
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
