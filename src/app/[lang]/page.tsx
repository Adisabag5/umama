import Link from "next/link";
import { notFound } from "next/navigation";
import { hasLocale } from "@/core/locale";
import { getDictionary } from "@/i18n/dictionaries";
import { formatDeadline, formatFriday } from "@/core/format";
import { DISH_CATEGORIES } from "@/core/menu";
import { getCurrentMenu } from "@/server/menu/current-menu";
import { MenuBrowser, type MenuDish } from "@/features/menu/menu-browser";

// The menu page: this Friday's menu from Supabase. The page is exactly one
// screen tall: the header stays put and only the dish list scrolls.
export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const [dict, menu] = await Promise.all([
    getDictionary(lang),
    getCurrentMenu(),
  ]);
  const other = lang === "he" ? "en" : "he";

  const dishes: MenuDish[] =
    menu?.dishes.map((d) => ({
      id: d.id,
      category: d.category,
      name: d.name[lang],
      note: d.note[lang],
      description: d.description[lang],
      priceAgorot: d.priceAgorot,
      photo: d.photoUrl,
      portionsLeft: d.portionsLeft,
    })) ?? [];

  // Only groups that have dishes this week get a tab.
  const groups = DISH_CATEGORIES
    .filter((id) => dishes.some((d) => d.category === id))
    .map((id) => ({ id, label: dict.home.categories[id] }));

  return (
    <main className="mx-auto flex h-dvh w-full max-w-md flex-col overflow-hidden px-5 pt-4">
      <header className="flex shrink-0 items-center justify-between">
        <div className="flex items-baseline gap-3">
          <h1
            dir="ltr"
            className="font-brand text-4xl italic leading-none tracking-tight text-accent"
          >
            Umama
          </h1>
          <p className="text-sm text-ink-muted">{dict.home.tagline}</p>
        </div>
        <Link
          href={`/${other}`}
          aria-label={dict.home.switchLanguageLabel}
          className="rounded-lg px-2 py-1 text-xs text-ink-muted hover:bg-surface-soft"
        >
          {dict.home.switchLanguage}
        </Link>
      </header>

      {menu && groups.length > 0 ? (
        <>
          <p className="mt-3 shrink-0 rounded-xl bg-accent-soft px-4 py-1.5 text-center text-xs text-accent-soft-ink">
            {menu.ordersOpen
              ? dict.home.deadline
                  .replace("{deadline}", formatDeadline(menu.orderDeadline, lang))
                  .replace("{friday}", formatFriday(menu.fridayDate, lang))
              : dict.home.closed}
          </p>
          <MenuBrowser
            lang={lang}
            menuId={menu.id}
            pickupSlots={menu.pickupSlots}
            categories={groups}
            dishes={dishes}
            labels={{
              groups: dict.home.menuTitle,
              add: dict.home.add,
              about: dict.home.about,
              orderBar: dict.home.orderBar,
            }}
            t={dict.order}
            ordersOpen={menu.ordersOpen}
          />
        </>
      ) : (
        <section className="flex flex-1 flex-col items-center justify-center gap-2 pb-16 text-center">
          <h2 className="text-xl font-medium">{dict.home.noMenuTitle}</h2>
          <p className="max-w-xs text-sm text-ink-muted">
            {dict.home.noMenuBody}
          </p>
        </section>
      )}
    </main>
  );
}
