import { describe, expect, it } from "vitest";
import he from "@/i18n/dictionaries/he.json";
import en from "@/i18n/dictionaries/en.json";
import { orderMessage, whatsappLink, type SavedOrder } from "./whatsapp";

const order: SavedOrder = {
  number: 12,
  total_agorot: 16500,
  items: [
    { name_he: "עוף בתנור", name_en: "Roast chicken", quantity: 2, unit_price_agorot: 6000 },
    { name_he: "אורז", name_en: "Rice", quantity: 1, unit_price_agorot: 4500 },
  ],
};
const who = { name: "Dana", phone: "+972501234567", pickupSlot: "12:00–13:00", notes: "" };

describe("orderMessage", () => {
  it("writes the order in Hebrew", () => {
    expect(orderMessage("he", he.whatsapp, order, who, "2026-12-18")).toBe(
      [
        "שלום Umama! הזמנה חדשה #12",
        "",
        "שם: Dana",
        "טלפון: 050-123-4567",
        "איסוף: שישי 18.12, 12:00–13:00",
        "",
        "• 2 × עוף בתנור — 120\u00a0₪",
        "• 1 × אורז — 45\u00a0₪",
        "",
        "סה״כ: 165\u00a0₪",
      ].join("\n"),
    );
  });

  it("writes the order in English, with notes", () => {
    const text = orderMessage("en", en.whatsapp, order, { ...who, notes: "No nuts" }, "2026-12-18");
    expect(text).toContain("Hi Umama! New order #12");
    expect(text).toContain("Pickup: Friday 18 Dec, 12:00–13:00");
    expect(text).toContain("• 2 × Roast chicken — ₪120");
    expect(text.endsWith("Total: ₪165\n\nNotes: No nuts")).toBe(true);
  });

  it("leaves the date out when the menu's Friday is unknown", () => {
    expect(orderMessage("en", en.whatsapp, order, who, null)).toContain(
      "Pickup: Friday, 12:00–13:00",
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
