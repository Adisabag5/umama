// Run by playwright.config.ts right after check-test-database.mjs proved the
// database is a throwaway: one open menu with one dish, for the ordering
// tests. Safe to run again (each Playwright worker loads the config).
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
const MENU = "a0000000-0000-4000-8000-0000000000e2";
const DISH = "d0000000-0000-4000-8000-0000000000e2";

async function upsert(table, row) {
  const res = await fetch(`${url}/rest/v1/${table}`, {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates",
    },
    body: JSON.stringify(row),
  });
  if (!res.ok) throw new Error(`Seeding ${table} failed: ${res.status} ${await res.text()}`);
}

await upsert("dishes", {
  id: DISH,
  category: "mains",
  name_he: "עוף בתנור",
  name_en: "Roast chicken",
  price_agorot: 6000,
});
await upsert("menus", {
  id: MENU,
  friday_date: "2099-01-02",
  order_deadline: "2099-01-01T20:00:00Z",
  pickup_slots: ["12:00–13:00"],
  status: "open",
});
await upsert("menu_items", { menu_id: MENU, dish_id: DISH });
