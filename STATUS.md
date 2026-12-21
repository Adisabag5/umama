# STATUS — Umama

<!-- One screen, always current. Replace old text; don't append history (git keeps it).
     Read at the start of every session; update at the end of any session that changed something. -->

- **State:** active
- **Stage:** milestone 7 (launch) is next; milestones 1–6 done. The code now follows the
  React + Next standard (branch `standard/react-next`, not merged). See "Next up" in CLAUDE.md.
- **Last updated:** 2026-12-21

## Where I stopped

Moved the code onto the standard on branch `standard/react-next`: new folders, settings
checked at start, Zod on every action, ESLint + Prettier, 181 Vitest tests, Playwright set
up (not run), CI, security headers, React Compiler. `pnpm check` passes. Looks and works
the same. Separately, the ops agent's MCP server (`src/mcp/`) is started on `main`,
not committed.

## Next step

Adi reviews and merges `standard/react-next`. Then pick: the UX and design pass, or the
ops agent's MCP server (it must move to the new folders: `src/lib/` is gone).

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
