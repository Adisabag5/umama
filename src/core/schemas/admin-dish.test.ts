import { describe, expect, it } from "vitest";
import { invalid } from "@/core/action-result";
import { DISH_ERRORS, dishFormFields, dishFormSchema } from "./admin-dish";

function form(fields: Record<string, string>) {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
}
const valid = {
  category: "mains",
  name_he: " עוף ",
  name_en: "Chicken",
  price: "45.5",
  sort_order: "2",
  note_he: "",
  note_en: "",
  description_he: "",
  description_en: "",
  photo_url: "",
  photo_url_before: "",
  active: "on",
};
const codeFor = (fields: Record<string, string>) => {
  const r = dishFormSchema.safeParse(dishFormFields(form(fields)));
  return r.success ? null : invalid(r.error, DISH_ERRORS, "save_failed").error.code;
};

describe("dishFormSchema", () => {
  it("reads the dish form", () => {
    expect(dishFormSchema.parse(dishFormFields(form(valid)))).toMatchObject({
      category: "mains",
      name_he: "עוף",
      price_agorot: 4550,
      sort_order: 2,
      active: true,
    });
  });

  it("an unticked checkbox means hidden; an empty order means 0", () => {
    const { active, ...rest } = valid;
    void active;
    expect(dishFormSchema.parse(dishFormFields(form({ ...rest, sort_order: "" })))).toMatchObject({
      active: false,
      sort_order: 0,
    });
  });

  it("cuts long names instead of rejecting them", () => {
    expect(
      dishFormSchema.parse(dishFormFields(form({ ...valid, name_en: "x".repeat(90) }))).name_en,
    ).toHaveLength(80);
  });

  it.each([
    [{ category: "desserts" }, "bad_category"],
    [{ name_he: "  " }, "missing_name"],
    [{ name_en: "" }, "missing_name"],
    [{ price: "" }, "bad_price"],
    [{ price: "abc" }, "bad_price"],
    [{ sort_order: "1.5" }, "bad_sort_order"],
  ])("rejects %j with %s", (change, code) => {
    expect(codeFor({ ...valid, ...change })).toBe(code);
  });

  it("reports the first problem in form order", () => {
    expect(codeFor({ ...valid, category: "x", price: "x" })).toBe("bad_category");
  });
});
