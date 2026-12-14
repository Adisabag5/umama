import Link from "next/link";
import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

// Placeholder home page until the menu (Milestone 4) is built.
export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const other = lang === "he" ? "en" : "he";

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="text-5xl font-bold">{lang === "he" ? "אומאמא" : "Umama"}</h1>
      <p className="text-xl">{dict.home.tagline}</p>
      <p className="opacity-70">{dict.home.comingSoon}</p>
      <Link href={`/${other}`} className="mt-6 underline">
        {dict.home.switchLanguage}
      </Link>
    </main>
  );
}
