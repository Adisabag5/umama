# STATUS — Umama

<!-- One screen, always current. Replace old text; don't append history (git keeps it).
     Read at the start of every session; update at the end of any session that changed something. -->

- **State:** active
- **Stage:** milestone 7 (launch) is next; milestones 1–6 done. The React + Next standard
  is merged and Vercel deploys `main`. See "Next up" in CLAUDE.md.
- **Last updated:** 2026-12-22

## Where I stopped

`fix/order-safety` (PR open, not merged): a retried order is saved once, orders are
limited per internet connection, an order never renames a client, and next week's menu
shows once this week's closes. Needs migration 0005. The ops agent's MCP server is parked
in `~/DEV/umama-parked/mcp-server-2026-12-21/` (its README says how to bring it back).

## Next step

Apply the migrations, merge, then place a test order on the live site. After that: the UX
and design pass, or the ops agent's MCP server (under the standard it needs its own home,
e.g. a top-level `mcp/` with its own lint block).

## Needs Adi

- **Apply migration `0005_safer_orders.sql`** in Supabase → SQL Editor before merging
  `fix/order-safety` (ordering and the admin's orders page fail without it). Run
  `0004_restore_order_limits.sql` first if it hasn't been run yet.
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
