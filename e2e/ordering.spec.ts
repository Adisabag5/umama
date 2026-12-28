import { expect, test } from "@playwright/test";

// Places real orders in the throwaway test database (never production, see
// playwright.config.ts). Each run of the test uses its own phone number.

const rest = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1`;
const key = process.env.SUPABASE_SECRET_KEY ?? "";

async function ordersOf(phone: string): Promise<{ number: number; client_name: string }[]> {
  const res = await fetch(
    `${rest}/orders?select=number,client_name,clients!inner(phone)&clients.phone=eq.${encodeURIComponent(phone)}`,
    { headers: { apikey: key, Authorization: `Bearer ${key}` } },
  );
  expect(res.ok).toBe(true);
  return (await res.json()) as { number: number; client_name: string }[];
}

test("an order whose answer was lost is saved once, even after a reload", async ({ page }) => {
  const digits = String(Math.floor(Math.random() * 1e7)).padStart(7, "0");
  const phone = `+97250${digits}`;

  async function sendOrder() {
    await page.getByRole("button", { name: /Your order/ }).click();
    await page.getByLabel("Name").fill("Dana");
    await page.getByLabel("Mobile phone").fill(`050${digits}`);
    await page.getByRole("button", { name: /Send order/ }).click();
  }

  // The server gets the order and saves it; its answer never arrives.
  await page.goto("/en");
  await page.route("**/en", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    await route.fetch();
    await route.abort("connectionreset");
  });
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await sendOrder();
  await expect(page.getByText(/The connection dropped/)).toBeVisible();
  const [saved] = await ordersOf(phone);
  expect(saved?.client_name).toBe("Dana");

  // Send again, still without an answer; then reload (the cart is
  // kept) and order again.
  const lost = page.waitForEvent("requestfailed", (r) => r.method() === "POST");
  await page.getByRole("button", { name: /Send order/ }).click();
  await lost;
  await expect(page.getByRole("button", { name: /Send order/ })).toBeEnabled();
  await page.unroute("**/en");
  await page.reload();
  await sendOrder();

  await expect(page.getByText("Order received!")).toBeVisible();
  await expect(page.getByText(`Order #${saved?.number} · ₪60`)).toBeVisible();
  expect(await ordersOf(phone)).toHaveLength(1);
});
