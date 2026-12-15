import Link from "next/link";
import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { categories, sampleMenu } from "@/lib/sample-menu";
import { MenuBrowser, type MenuDish } from "./menu-browser";

// Design mockup of the menu page (Milestone 2). The menu is hard-coded and
// the buttons do nothing yet; the cart arrives in Milestone 5.
// The page is exactly one screen tall: the header stays put and only the
// dish list scrolls (it takes at least 75% of the screen).
export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const other = lang === "he" ? "en" : "he";

  const dishes: MenuDish[] = sampleMenu.map((d) => ({
    id: d.id,
    category: d.category,
    name: d.name[lang],
    note: d.note[lang],
    description: d.description[lang],
    price: d.price,
    photo: d.photo,
  }));

  // Mockup only: pretend the first two dishes are in the order.
  const picked = sampleMenu.slice(0, 2);
  const order = {
    count: picked.length,
    total: picked.reduce((sum, d) => sum + d.price, 0),
  };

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

      <p className="mt-3 shrink-0 rounded-xl bg-accent-soft px-4 py-1.5 text-center text-xs text-accent-soft-ink">
        {dict.home.deadline}
      </p>

      <MenuBrowser
        categories={categories.map((id) => ({
          id,
          label: dict.home.categories[id],
        }))}
        dishes={dishes}
        labels={{
          groups: dict.home.menuTitle,
          add: dict.home.add,
          about: dict.home.about,
          orderBar: dict.home.orderBar,
        }}
        order={order}
      />
    </main>
  );
}
