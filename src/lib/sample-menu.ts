// TEMPORARY: a hard-coded menu for the design mockup (Milestone 2).
// It is replaced by the weekly menu from Supabase in Milestone 4.
// Photos: Wikimedia Commons, free licenses (CC BY / CC BY-SA), mockup only.

// The menu groups, in the order they appear on the page.
export const categories = ["mains", "sides", "salads"] as const;
export type Category = (typeof categories)[number];

export type SampleDish = {
  id: string;
  category: Category;
  name: { he: string; en: string };
  note: { he: string; en: string };
  description: { he: string; en: string };
  price: number; // shekels
  photo: string;
};

const commons = (path: string) =>
  `https://thumb.wikimedia.org/wikipedia/commons/thumb/${path}`;

export const sampleMenu: SampleDish[] = [
  {
    id: "roast-chicken",
    category: "mains",
    name: { he: "עוף צלוי עם תפוחי אדמה", en: "Roast chicken with potatoes" },
    note: { he: "עוף שלם · ל-4 סועדים", en: "Whole chicken · serves 4" },
    description: {
      he: "עוף שלם מושרה בלילה במרינדה של שום, לימון ופפריקה, נצלה לאט בתנור על מצע תפוחי אדמה שסופגים את כל הטעמים. מגיע חם, מוכן לשולחן.",
      en: "A whole chicken marinated overnight in garlic, lemon and paprika, slow-roasted on a bed of potatoes that soak up all the juices. Comes hot and ready for the table.",
    },
    price: 120,
    photo: commons(
      "1/1d/Roasted_Chicken_with_Potato.jpg/960px-Roasted_Chicken_with_Potato.jpg",
    ),
  },
  {
    id: "schnitzel",
    category: "mains",
    name: { he: "שניצל עוף", en: "Chicken schnitzel" },
    note: { he: "8 יחידות · פריך ביתי", en: "8 pieces · crispy, homemade" },
    description: {
      he: "חזה עוף דק בציפוי פירורי לחם ושומשום, מטוגן עד שהוא זהוב ופריך. ילדים אוהבים, מבוגרים גם.",
      en: "Thin chicken breast in a breadcrumb and sesame coating, fried golden and crisp. Kids love it, grown-ups too.",
    },
    price: 95,
    photo: commons(
      "c/ce/Chicken_schnitzel_from_Brotzeit.jpg/960px-Chicken_schnitzel_from_Brotzeit.jpg",
    ),
  },
  {
    id: "shakshuka",
    category: "mains",
    name: { he: "שקשוקה", en: "Shakshuka" },
    note: { he: "מחבת ל-2 · רוטב עגבניות", en: "Pan for 2 · tomato sauce" },
    description: {
      he: "ביצים ברוטב עגבניות ופלפלים מבושל לאט עם כמון ופפריקה מעושנת. מומלץ לחמם ולנגב עם חלה.",
      en: "Eggs in a slow-cooked tomato and pepper sauce with cumin and smoked paprika. Warm it up and wipe the pan with challah.",
    },
    price: 55,
    photo: commons("2/26/Shakshuka1.jpg/960px-Shakshuka1.jpg"),
  },
  {
    id: "roasted-vegetables",
    category: "sides",
    name: { he: "ירקות שורש בתנור", en: "Oven-roasted root vegetables" },
    note: { he: "תפוחי אדמה, גזר, בטטה · ל-4", en: "Potato, carrot, sweet potato · serves 4" },
    description: {
      he: "תפוחי אדמה, גזר ובטטה בשמן זית, רוזמרין ומלח גס, צלויים עד שהקצוות מתקרמלים.",
      en: "Potato, carrot and sweet potato with olive oil, rosemary and coarse salt, roasted until the edges caramelize.",
    },
    price: 40,
    photo: commons(
      "7/74/Roasted_potatoes%2C_carrots_and_sweet_potatoes%2C_home_cooking_in_Brisbane%2C_2020.jpg/960px-Roasted_potatoes%2C_carrots_and_sweet_potatoes%2C_home_cooking_in_Brisbane%2C_2020.jpg",
    ),
  },
  {
    id: "sweet-potato",
    category: "sides",
    name: { he: "בטטה צלויה", en: "Roasted sweet potato" },
    note: { he: "עם שמן זית ותימין · ל-4", en: "Olive oil and thyme · serves 4" },
    description: {
      he: "פרוסות בטטה צלויות בשמן זית ותימין, רכות מבפנים ופריכות בשוליים.",
      en: "Sweet potato slices roasted with olive oil and thyme, soft inside and crisp at the edges.",
    },
    price: 35,
    photo: commons("4/42/Roasted_Sweet_Potato.jpg/960px-Roasted_Sweet_Potato.jpg"),
  },
  {
    id: "hummus",
    category: "salads",
    name: { he: "חומוס ביתי עם פיתות", en: "Homemade hummus with pita" },
    note: { he: "קופסה גדולה · 4 פיתות", en: "Large tub · 4 pitas" },
    description: {
      he: "חומוס חלק שמכינים מגרגירים שהושרו בלילה, עם טחינה גולמית, לימון ושום. מגיע עם ארבע פיתות טריות.",
      en: "Smooth hummus made from chickpeas soaked overnight, with raw tahini, lemon and garlic. Comes with four fresh pitas.",
    },
    price: 45,
    photo: commons(
      "9/90/Homemade_hummus_and_pita_03.jpg/960px-Homemade_hummus_and_pita_03.jpg",
    ),
  },
  {
    id: "tabbouleh",
    category: "salads",
    name: { he: "טבולה", en: "Tabbouleh" },
    note: { he: "פטרוזיליה, בורגול, לימון", en: "Parsley, bulgur, lemon" },
    description: {
      he: "הרבה פטרוזיליה, מעט בורגול, עגבניות, נענע ולימון. רענן וחמצמץ, מאזן את המנות החמות.",
      en: "Lots of parsley, a little bulgur, tomato, mint and lemon. Fresh and tangy, a balance for the hot dishes.",
    },
    price: 30,
    photo: commons(
      "b/ba/Flickr_-_cyclonebill_-_Tabbouleh.jpg/960px-Flickr_-_cyclonebill_-_Tabbouleh.jpg",
    ),
  },
  {
    id: "challah",
    category: "salads",
    name: { he: "חלה קלועה לשבת", en: "Braided Shabbat challah" },
    note: { he: "חלה גדולה · אפויה בשישי בבוקר", en: "Large · baked Friday morning" },
    description: {
      he: "חלה מתוקה קלועה משש רצועות, מוברשת בביצה ואפויה בשישי בבוקר כדי שתגיע אליכם טרייה.",
      en: "A sweet six-strand braided challah, brushed with egg and baked on Friday morning so it reaches you fresh.",
    },
    price: 25,
    photo: commons(
      "0/09/Challah_Bread_Six_Braid_1.JPG/960px-Challah_Bread_Six_Braid_1.JPG",
    ),
  },
];
