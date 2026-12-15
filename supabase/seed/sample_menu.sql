-- Umama · SAMPLE data for trying the site. Optional; run after 0001_init.sql.
-- Eight sample dishes (stock photos from Wikimedia Commons) and an OPEN menu
-- for Friday 18 Dec 2026 with all of them. Replace with Adi's real menu later.

insert into dishes
  (category, name_he, name_en, note_he, note_en, description_he, description_en,
   price_agorot, photo_url, sort_order)
values
  ('mains', 'עוף צלוי עם תפוחי אדמה', 'Roast chicken with potatoes', 'עוף שלם · ל-4 סועדים', 'Whole chicken · serves 4',
   'עוף שלם מושרה בלילה במרינדה של שום, לימון ופפריקה, נצלה לאט בתנור על מצע תפוחי אדמה שסופגים את כל הטעמים. מגיע חם, מוכן לשולחן.',
   'A whole chicken marinated overnight in garlic, lemon and paprika, slow-roasted on a bed of potatoes that soak up all the juices. Comes hot and ready for the table.',
   12000, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1d/Roasted_Chicken_with_Potato.jpg/960px-Roasted_Chicken_with_Potato.jpg', 1),
  ('mains', 'שניצל עוף', 'Chicken schnitzel', '8 יחידות · פריך ביתי', '8 pieces · crispy, homemade',
   'חזה עוף דק בציפוי פירורי לחם ושומשום, מטוגן עד שהוא זהוב ופריך. ילדים אוהבים, מבוגרים גם.',
   'Thin chicken breast in a breadcrumb and sesame coating, fried golden and crisp. Kids love it, grown-ups too.',
   9500, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/ce/Chicken_schnitzel_from_Brotzeit.jpg/960px-Chicken_schnitzel_from_Brotzeit.jpg', 2),
  ('mains', 'שקשוקה', 'Shakshuka', 'מחבת ל-2 · רוטב עגבניות', 'Pan for 2 · tomato sauce',
   'ביצים ברוטב עגבניות ופלפלים מבושל לאט עם כמון ופפריקה מעושנת. מומלץ לחמם ולנגב עם חלה.',
   'Eggs in a slow-cooked tomato and pepper sauce with cumin and smoked paprika. Warm it up and wipe the pan with challah.',
   5500, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/26/Shakshuka1.jpg/960px-Shakshuka1.jpg', 3),
  ('sides', 'ירקות שורש בתנור', 'Oven-roasted root vegetables', 'תפוחי אדמה, גזר, בטטה · ל-4', 'Potato, carrot, sweet potato · serves 4',
   'תפוחי אדמה, גזר ובטטה בשמן זית, רוזמרין ומלח גס, צלויים עד שהקצוות מתקרמלים.',
   'Potato, carrot and sweet potato with olive oil, rosemary and coarse salt, roasted until the edges caramelize.',
   4000, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/74/Roasted_potatoes%2C_carrots_and_sweet_potatoes%2C_home_cooking_in_Brisbane%2C_2020.jpg/960px-Roasted_potatoes%2C_carrots_and_sweet_potatoes%2C_home_cooking_in_Brisbane%2C_2020.jpg', 1),
  ('sides', 'בטטה צלויה', 'Roasted sweet potato', 'עם שמן זית ותימין · ל-4', 'Olive oil and thyme · serves 4',
   'פרוסות בטטה צלויות בשמן זית ותימין, רכות מבפנים ופריכות בשוליים.',
   'Sweet potato slices roasted with olive oil and thyme, soft inside and crisp at the edges.',
   3500, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/42/Roasted_Sweet_Potato.jpg/960px-Roasted_Sweet_Potato.jpg', 2),
  ('salads', 'חומוס ביתי עם פיתות', 'Homemade hummus with pita', 'קופסה גדולה · 4 פיתות', 'Large tub · 4 pitas',
   'חומוס חלק שמכינים מגרגירים שהושרו בלילה, עם טחינה גולמית, לימון ושום. מגיע עם ארבע פיתות טריות.',
   'Smooth hummus made from chickpeas soaked overnight, with raw tahini, lemon and garlic. Comes with four fresh pitas.',
   4500, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/90/Homemade_hummus_and_pita_03.jpg/960px-Homemade_hummus_and_pita_03.jpg', 1),
  ('salads', 'טבולה', 'Tabbouleh', 'פטרוזיליה, בורגול, לימון', 'Parsley, bulgur, lemon',
   'הרבה פטרוזיליה, מעט בורגול, עגבניות, נענע ולימון. רענן וחמצמץ, מאזן את המנות החמות.',
   'Lots of parsley, a little bulgur, tomato, mint and lemon. Fresh and tangy, a balance for the hot dishes.',
   3000, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/ba/Flickr_-_cyclonebill_-_Tabbouleh.jpg/960px-Flickr_-_cyclonebill_-_Tabbouleh.jpg', 2),
  ('salads', 'חלה קלועה לשבת', 'Braided Shabbat challah', 'חלה גדולה · אפויה בשישי בבוקר', 'Large · baked Friday morning',
   'חלה מתוקה קלועה משש רצועות, מוברשת בביצה ואפויה בשישי בבוקר כדי שתגיע אליכם טרייה.',
   'A sweet six-strand braided challah, brushed with egg and baked on Friday morning so it reaches you fresh.',
   2500, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/09/Challah_Bread_Six_Braid_1.JPG/960px-Challah_Bread_Six_Braid_1.JPG', 3);

insert into menus (friday_date, order_deadline, pickup_slots, status)
values ('2026-12-18', '2026-12-16 22:00 Asia/Jerusalem',
        array['12:00–13:00', '13:00–14:00', '14:00–15:00'], 'open');

insert into menu_items (menu_id, dish_id, sort_order)
select m.id, d.id, d.sort_order
from menus m cross join dishes d
where m.friday_date = '2026-12-18';
