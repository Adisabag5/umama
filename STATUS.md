# STATUS — Umama

<!-- One screen, always current. Replace old text; don't append history (git keeps it).
     Read at the start of every session; update at the end of any session that changed something. -->

- **State:** active
- **Stage:** milestone 7 (launch) is next; milestones 1–6 done. The code now follows the
  React + Next standard (branch `standard/react-next`, not merged). See "Next up" in CLAUDE.md.
- **Last updated:** 2026-12-23

## Where I stopped

Fixed the Codex review of PR #1 (U-01…U-17) on `standard/react-next`: no
oversell when a cancelled order is restored (migration 0004, not applied), failed reads
never look empty, CI and e2e use a throwaway Supabase stack (never production), photo and
form races, field-level form errors, allowlisted logs, the order form as a form action,
strict ids, explicit columns, locale money. 311 Vitest tests, 2 database tests, 12 e2e.
`pnpm check` passes. Separately, the ops agent's MCP server (`src/mcp/`) is started on
`main`, not committed.

Admin speed (branch `perf/admin-query-cache`, not merged, 2026-12-22): the admin reads
through TanStack Query, so pages already opened show at once. Tested against a fake
Supabase only; the live site hasn't been checked.

## Next step

Adi's order (2026-12-23): 1. finish the real menu, 2. finish the MCP server, 3. decide where
to host. Details: "Next up" in CLAUDE.md.

Adi decides the items below, then reviews and merges `standard/react-next`. Then pick: the
UX and design pass, or the ops agent's MCP server. It imports nothing from the app, but
under the standard it needs its own home (e.g. a top-level `mcp/` with its own lint block
and settings): `src/mcp/` fits no standard folder, reads `process.env` and Supabase
directly, and can't import `server/*` (those files are `server-only`). Regenerate
`pnpm-lock.yaml` when merging.

## Needs Adi

- Where to host: Vercel Pro or an own small server (Vercel's free plan is non-commercial).
- Review the admin speed PR, then check it on the live site.
- **Apply migration `0004_restore_order_limits.sql`** in Supabase → SQL Editor, before
  merging (without it, restoring a cancelled order can oversell a limited dish).
- A separate test Supabase project, for safe Vercel Preview deploys and admin sign-in
  e2e tests (CA-13). Until then, don't give Vercel Preview the production keys.
- Recipes/ingredients data model for the shopping list (blocks the shopping list).
- Connect Vercel and choose a domain (launch).

## Links

- Repo: https://github.com/Adisabag5/umama
- Deployed: - (Vercel not connected yet)
- Details: CLAUDE.md
