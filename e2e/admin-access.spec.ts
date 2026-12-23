import { expect, test } from "@playwright/test";

// Signed-out visitors never see an admin page (CA-2).
for (const path of ["/admin", "/admin/dishes", "/admin/menus", "/admin/dishes/new"]) {
  test(`${path} sends a signed-out visitor to sign in`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL(/\/admin\/login$/);
    await expect(page.getByRole("button", { name: "כניסה" })).toBeVisible();
  });
}

// Nor the data behind them: the proxy doesn't cover /api.
for (const path of ["orders", "menus", "dishes", "menus/x", "dishes/x"]) {
  test(`/api/admin/${path} tells a signed-out visitor nothing`, async ({ request }) => {
    const response = await request.get(`/api/admin/${path}`);
    expect(response.status()).toBe(401);
    expect(await response.json()).toEqual({ error: "signed_out" });
    expect(response.headers()["cache-control"]).toBe("private, no-store");
  });
}

// To add once the test project exists (each with its own data and session,
// TE-3): place an order end to end and check the stored total; sign in as
// the test admin and change an order's status; a non-admin account is sent
// back to the sign-in page.
