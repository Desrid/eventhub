export type Locale = "ru" | "en";
export type Localized = { ru: string; en: string };
export type Event = {
  id: string;
  slug: string;
  title: Localized;
  description: Localized;
  city: string;
  cityEn: string;
  topic: "development" | "design" | "product" | "data";
  format: "conference" | "workshop" | "meetup";
  startsAt: string;
  timezone: string;
  registrationOpensAt: string;
  capacity: number;
  available: number;
  price: number;
  venue: Localized;
  address: Localized;
  cover: "orbit" | "type" | "grid" | "wave" | "blocks" | "nodes";
  speakers: { name: string; role: Localized; initials: string }[];
  program: { time: string; title: Localized }[];
};
export type Filters = {
  q?: string;
  city?: string;
  topic?: string;
  from?: string;
  to?: string;
  available?: string;
  sort?: string;
  lang?: string;
};
export const topicLabels = {
  development: { ru: "Разработка", en: "Development" },
  design: { ru: "Дизайн", en: "Design" },
  product: { ru: "Продукт", en: "Product" },
  data: { ru: "Данные и AI", en: "Data & AI" },
};
export const formatLabels = {
  conference: { ru: "Конференция", en: "Conference" },
  workshop: { ru: "Воркшоп", en: "Workshop" },
  meetup: { ru: "Митап", en: "Meetup" },
};
export const localeOf = (value?: string): Locale =>
  value === "en" ? "en" : "ru";
export function filterEvents(events: Event[], f: Filters): Event[] {
  const query = (f.q || "").trim().toLocaleLowerCase();
  return events
    .filter(
      (e) =>
        (!query ||
          [
            e.title.ru,
            e.title.en,
            e.description.ru,
            e.description.en,
            e.city,
            e.cityEn,
          ]
            .join(" ")
            .toLocaleLowerCase()
            .includes(query)) &&
        (!f.city || e.city === f.city) &&
        (!f.topic || e.topic === f.topic) &&
        (!f.from || eventDay(e) >= f.from) &&
        (!f.to || eventDay(e) <= f.to) &&
        (f.available !== "1" || e.available > 0),
    )
    .sort((a, b) =>
      f.sort === "price"
        ? a.price - b.price
        : Date.parse(a.startsAt) - Date.parse(b.startsAt),
    );
}
export function eventDate(event: Event, lang: Locale, long = false) {
  return new Intl.DateTimeFormat(lang === "ru" ? "ru-RU" : "en-GB", {
    day: "numeric",
    month: long ? "long" : "short",
    timeZone: event.timezone,
  }).format(new Date(event.startsAt));
}
export function eventDay(event: Event): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: event.timezone,
  }).formatToParts(new Date(event.startsAt));
  const part = (type: string) => parts.find((p) => p.type === type)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}
export function eventTime(event: Event, lang: Locale) {
  return new Intl.DateTimeFormat(lang === "ru" ? "ru-RU" : "en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: event.timezone,
    timeZoneName: "shortOffset",
  }).format(new Date(event.startsAt));
}
export function money(price: number, lang: Locale) {
  return price === 0
    ? lang === "ru"
      ? "Бесплатно"
      : "Free"
    : new Intl.NumberFormat(lang === "ru" ? "ru-RU" : "en-GB", {
        style: "currency",
        currency: "RUB",
        minimumFractionDigits: price % 100 === 0 ? 0 : 2,
        maximumFractionDigits: 2,
      }).format(price / 100);
}
export async function loadEvents(): Promise<{
  events: Event[];
  error: boolean;
}> {
  try {
    const response = await fetch(
      `${process.env.API_INTERNAL_URL || "http://127.0.0.1:8000"}/api/v1/events`,
      { cache: "no-store", signal: AbortSignal.timeout(4000) },
    );
    if (!response.ok) throw new Error("API unavailable");
    const data = await response.json();
    return { events: data.items, error: false };
  } catch {
    return { events: [], error: true };
  }
}
