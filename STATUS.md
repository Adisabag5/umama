# STATUS — Umama

<!-- One screen, always current. Replace old text; don't append history (git keeps it).
     Read at the start of every session; update at the end of any session that changed something. -->

- **State:** active
- **Stage:** milestone 7 (launch) is next; milestones 1–6 done. The code now follows the
  React + Next standard (branch `standard/react-next`, not merged). See "Next up" in CLAUDE.md.
- **Last updated:** 2026-12-21

## Where I stopped

Moved the code onto the standard on branch `standard/react-next`: new folders, settings
checked with Zod (the secret key only when the admin needs it, so builds don't need it),
every action checks the admin first then parses with Zod, ESLint + Prettier, 187 Vitest
tests, Playwright set up (not run), CI, security headers, React Compiler. `pnpm check`
passes. Looks and works the same. Separately, the ops agent's MCP server (`src/mcp/`) is
started on `main`, not committed.

## Next step

Adi reviews and merges `standard/react-next`. Then pick: the UX and design pass, or the
ops agent's MCP server. It imports nothing from the app, but under the standard it needs
its own home (e.g. a top-level `mcp/` with its own lint block and settings): `src/mcp/`
fits no standard folder, reads `process.env` and Supabase directly, and can't import
`server/*` (those files are `server-only`). Regenerate `pnpm-lock.yaml` when merging.

## Needs Adi

- A separate test Supabase project (blocks e2e tests and safe Vercel Preview, CA-13).
  Until then, don't give Vercel Preview the production keys.
- Repository variables for CI: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
- Recipes/ingredients data model for the shopping list (blocks the shopping list).
- Connect Vercel and choose a domain (launch).

## Links

- Repo: https://github.com/Adisabag5/umama
- Deployed: - (Vercel not connected yet)
- Details: CLAUDE.md
