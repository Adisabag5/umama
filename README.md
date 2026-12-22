# Umama

The website of Umama (אומאמא), a one-person home-food business: a public menu and order
page in Hebrew and English, and a Hebrew admin page for orders, weekly menus and dishes.

Next.js (App Router) + Supabase, deployed on Vercel. Project rules and the code map are in
[CLAUDE.md](CLAUDE.md); the current state is in [STATUS.md](STATUS.md).

## Run it

Needs Node 24 (`.nvmrc`) and pnpm.

```bash
pnpm install
cp .env.example .env.local   # fill in the Supabase settings
pnpm dev                     # http://localhost:3000
```

The database is set up by pasting `supabase/migrations/*.sql` into the Supabase SQL Editor,
in number order.

## Check it

```bash
pnpm check   # lint, format check, types, tests, production build
pnpm test:db # database tests on a throwaway local Postgres (needs Docker)
pnpm e2e     # Playwright — only against a marked test database:
             # eval "$(supabase/test-db/stack.sh up | sed 's/^/export /')" && pnpm e2e
```
