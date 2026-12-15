import Link from "next/link";
import { notFound } from "next/navigation";
import { hasLocale, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import {
  categories,
  formatPrice,
  getCurrentMenu,
  KITCHEN_TIME_ZONE,
} from "@/lib/menu";
import { MenuBrowser, type MenuDish } from "./menu-browser";

const intlLocale: Record<Locale, string> = { he: "he-IL", en: "en-GB" };

// "יום רביעי 22:00" / "Wednesday 22:00", in Israel time.
function formatDeadline(iso: string, lang: Locale): string {
  return new Intl.DateTimeFormat(intlLocale[lang], {
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: KITCHEN_TIME_ZONE,
  }).format(new Date(iso));
}

// "18.12" / "18 Dec".
function formatFriday(date: string, lang: Locale): string {
  return new Intl.DateTimeFormat(intlLocale[lang], {
    day: "numeric",
    month: lang === "he" ? "numeric" : "short",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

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
      price: formatPrice(d.priceAgorot),
      photo: d.photoUrl,
    })) ?? [];

  // Only groups that have dishes this week get a tab.
  const groups = categories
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
            categories={groups}
            dishes={dishes}
            labels={{
              groups: dict.home.menuTitle,
              add: dict.home.add,
              about: dict.home.about,
            }}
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
