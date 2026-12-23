import { describe, expect, it } from "vitest";
import he from "@/i18n/dictionaries/he.json";
import en from "@/i18n/dictionaries/en.json";
import { orderMessage, whatsappLink, type SavedOrder } from "./whatsapp";

const order: SavedOrder = {
  number: 12,
  total_agorot: 16500,
  changed: false,
  items: [
    { name_he: "עוף בתנור", name_en: "Roast chicken", quantity: 2, unit_price_agorot: 6000 },
    { name_he: "אורז", name_en: "Rice", quantity: 1, unit_price_agorot: 4500 },
  ],
};

// Decided by Adi 2026-12-21 (U-11): only the order number and the dishes. The
// link is a URL, so nothing personal goes in it; the rest is in the admin.
describe("orderMessage", () => {
  it("writes the order number and the dishes in Hebrew, and nothing else", () => {
    expect(orderMessage("he", he.whatsapp, order)).toBe(
      [
        "שלום Umama! הזמנה חדשה #12",
        "",
        "• 2 × עוף בתנור — 120\u00a0₪",
        "• 1 × אורז — 45\u00a0₪",
      ].join("\n"),
    );
  });

  it("writes the same in English", () => {
    expect(orderMessage("en", en.whatsapp, order)).toBe(
      ["Hi Umama! New order #12", "", "• 2 × Roast chicken — ₪120", "• 1 × Rice — ₪45"].join("\n"),
    );
  });
});

describe("whatsappLink", () => {
  it("opens WhatsApp to Adi's number with the message typed", () => {
    expect(whatsappLink("972500000000", "Hi & bye")).toBe(
      "https://wa.me/972500000000?text=Hi%20%26%20bye",
    );
  });
  it("is null when the number isn't set up", () => {
    expect(whatsappLink(null, "Hi")).toBeNull();
  });
});
