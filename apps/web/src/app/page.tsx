import { Catalog } from "@/components/catalog";
import { Filters, loadEvents, localeOf } from "@/lib/events";
import type { Metadata } from "next";
export const dynamic = "force-dynamic";
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Filters>;
}): Promise<Metadata> {
  const f = await searchParams;
  const en = f.lang === "en",
    title = [en ? "Events" : "События", f.city, f.q]
      .filter(Boolean)
      .join(" · "),
    url =
      "/?" +
      new URLSearchParams(
        Object.entries(f).filter(([, v]) => !!v) as [string, string][],
      ).toString();
  return {
    title,
    alternates: {
      canonical: url,
      languages: { ru: "/?lang=ru", en: "/?lang=en" },
    },
    openGraph: {
      title: `${title} · EventHub`,
      description: en
        ? "Find your next conference, workshop or meetup."
        : "Найдите свою конференцию, воркшоп или митап.",
      url,
      locale: en ? "en_GB" : "ru_RU",
      type: "website",
    },
  };
}
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<Filters>;
}) {
  const filters = await searchParams;
  const { events, error } = await loadEvents();
  return (
    <Catalog
      events={events}
      error={error}
      filters={filters}
      lang={localeOf(filters.lang)}
    />
  );
}
