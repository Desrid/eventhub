import Link from "next/link";
import {
  ArrowUpRight,
  Search,
  SlidersHorizontal,
  ArrowDown,
} from "lucide-react";
import {
  Event,
  Filters,
  Locale,
  filterEvents,
  topicLabels,
  eventDate,
  money,
} from "@/lib/events";
import { Header, Footer, EventCard, Poster, Empty } from "./ui";
export function Catalog({
  events,
  filters,
  lang,
  preview = false,
  error = false,
}: {
  events: Event[];
  filters: Filters;
  lang: Locale;
  preview?: boolean;
  error?: boolean;
}) {
  const selected = filterEvents(events, filters),
    root = preview ? "/preview" : "/",
    feature = events.find((e) => e.format === "conference");
  const active = !!(
    filters.q ||
    filters.city ||
    filters.from ||
    filters.to ||
    filters.available
  );
  function topicUrl(topic: string) {
    const p = new URLSearchParams(
      Object.entries(filters).filter(([, v]) => !!v) as [string, string][],
    );
    if (topic) p.set("topic", topic);
    else p.delete("topic");
    p.set("lang", lang);
    return `${root}?${p}#events`;
  }
  return (
    <>
      <Header lang={lang} preview={preview} />
      {preview && (
        <aside className="preview-notice">
          {lang === "ru"
            ? "Дизайн-предпросмотр · События и доступность — примеры. Запись и оплата отключены."
            : "Design preview · Events and availability are samples. Booking and payment are disabled."}
        </aside>
      )}
      <main id="main">
        <section className="container hero">
          <div className="hero-copy">
            <div className="season">
              <span className="live-dot" />
              {lang === "ru"
                ? "Сезон новых знакомств открыт"
                : "A new season of connections"}
            </div>
            <h1>
              {lang === "ru" ? (
                <>
                  Быть там,
                  <br />
                  где{" "}
                  <span className="marked-word">
                    рождается
                    <span className="underline" />
                  </span>
                  <br />
                  следующее.
                </>
              ) : (
                <>
                  Be where
                  <br />
                  the{" "}
                  <span className="marked-word">
                    next big
                    <span className="underline" />
                  </span>
                  <br />
                  thing starts.
                </>
              )}
            </h1>
            <p>
              {lang === "ru"
                ? "Идеи, которые цепляют. Люди, с которыми по пути. Конференции, митапы и воркшопы для тех, кто делает."
                : "Ideas that stay with you. People on your wavelength. Conferences, meetups and workshops for people who build."}
            </p>
            <a className="hero-link" href="#events">
              {lang === "ru" ? "Найти своё событие" : "Find your next event"}
              <ArrowDown size={19} />
            </a>
          </div>
          {feature ? (
            <Link
              className="featured"
              href={`${preview ? "/preview" : ""}/events/${feature.slug}?lang=${lang}`}
            >
              <Poster event={feature} large />
              <div className="featured-info">
                <div className="featured-date">
                  <strong>{eventDate(feature, lang).split(" ")[0]}</strong>
                  <span>
                    {eventDate(feature, lang).split(" ").slice(1).join(" ")}
                  </span>
                </div>
                <div>
                  <span className="featured-city">
                    {lang === "ru" ? feature.city : feature.cityEn} ·{" "}
                    {lang === "ru" ? "Конференция" : "Conference"}
                  </span>
                  <h2>{feature.title[lang]}</h2>
                  <span>{money(feature.price, lang)}</span>
                </div>
                <span className="featured-action">
                  <ArrowUpRight size={25} />
                </span>
              </div>
            </Link>
          ) : (
            <div className="hero-note">
              <span className="huge-date">2026</span>
              <p>
                {lang === "ru"
                  ? "Ваше следующее событие уже близко."
                  : "Your next event is just around the corner."}
              </p>
            </div>
          )}
        </section>
        <section id="events" className="catalog-section">
          <div className="container">
            <div className="section-heading">
              <div>
                <h2>
                  {lang === "ru"
                    ? "Следующая встреча — здесь"
                    : "Your next connection starts here"}
                  <span className="count">{events.length}</span>
                </h2>
                <p>
                  {lang === "ru"
                    ? "Освободите место в календаре для чего-то важного."
                    : "Make room in your calendar for something that matters."}
                </p>
              </div>
              <span className="catalog-season">
                {selected[0] &&
                  new Intl.DateTimeFormat(lang === "ru" ? "ru-RU" : "en-GB", {
                    month: "long",
                    year: "numeric",
                    timeZone: selected[0].timezone,
                  }).format(new Date(selected[0].startsAt))}
              </span>
            </div>
            <form
              className="filter-form"
              method="get"
              action={`${root}#events`}
            >
              <input type="hidden" name="lang" value={lang} />
              {filters.topic && (
                <input type="hidden" name="topic" value={filters.topic} />
              )}
              <div className="search-field">
                <Search size={20} />
                <label className="sr-only" htmlFor="q">
                  {lang === "ru" ? "Поиск мероприятий" : "Search events"}
                </label>
                <input
                  id="q"
                  name="q"
                  defaultValue={filters.q}
                  placeholder={
                    lang === "ru"
                      ? "Событие, тема или что-то интересное"
                      : "An event, a topic, something interesting"
                  }
                />
              </div>
              <label className="city-select">
                <span className="sr-only">
                  {lang === "ru" ? "Город" : "City"}
                </span>
                <select name="city" defaultValue={filters.city || ""}>
                  <option value="">
                    {lang === "ru" ? "Все города" : "All cities"}
                  </option>
                  {Array.from(new Set(events.map((e) => e.city)))
                    .sort()
                    .map((city) => (
                      <option key={city} value={city}>
                        {lang === "ru"
                          ? city
                          : events.find((e) => e.city === city)?.cityEn}
                      </option>
                    ))}
                </select>
              </label>
              <button
                className="button button-dark filter-submit"
                type="submit"
              >
                {lang === "ru" ? "Найти" : "Search"}
                <ArrowUpRight size={17} />
              </button>
              <details className="advanced-filters" open={active || undefined}>
                <summary>
                  <SlidersHorizontal size={17} />
                  {lang === "ru" ? "Фильтры" : "Filters"}
                  {active && <span className="live-dot" />}
                </summary>
                <div className="advanced-inner">
                  <label>
                    {lang === "ru" ? "С даты" : "From"}
                    <input
                      type="date"
                      name="from"
                      defaultValue={filters.from}
                    />
                  </label>
                  <label>
                    {lang === "ru" ? "До даты" : "Until"}
                    <input type="date" name="to" defaultValue={filters.to} />
                  </label>
                  <label className="checkbox-field">
                    <input
                      type="checkbox"
                      name="available"
                      value="1"
                      defaultChecked={filters.available === "1"}
                    />
                    {lang === "ru"
                      ? "Только со свободными местами"
                      : "Seats available only"}
                  </label>
                  <label>
                    {lang === "ru" ? "Сортировка" : "Sort by"}
                    <select name="sort" defaultValue={filters.sort || "date"}>
                      <option value="date">
                        {lang === "ru" ? "По дате" : "Date"}
                      </option>
                      <option value="price">
                        {lang === "ru" ? "По цене" : "Price"}
                      </option>
                    </select>
                  </label>
                  <Link
                    className="text-link"
                    href={`${root}?lang=${lang}#events`}
                  >
                    {lang === "ru" ? "Сбросить" : "Reset"}
                  </Link>
                </div>
              </details>
            </form>
            <div
              className="topics"
              aria-label={lang === "ru" ? "Темы событий" : "Event topics"}
            >
              <Link
                aria-current={!filters.topic ? "page" : undefined}
                href={topicUrl("")}
              >
                {lang === "ru" ? "Все события" : "All events"}
              </Link>
              {Object.entries(topicLabels).map(([key, label]) => (
                <Link
                  key={key}
                  aria-current={filters.topic === key ? "page" : undefined}
                  href={topicUrl(key)}
                >
                  {label[lang]}
                </Link>
              ))}
            </div>
            {selected.length ? (
              <div className="events-grid">
                {selected.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    lang={lang}
                    preview={preview}
                  />
                ))}
              </div>
            ) : (
              <Empty lang={lang} error={error} />
            )}
            <div className="catalog-bottom">
              <span>
                {lang === "ru"
                  ? `Показано событий: ${selected.length}`
                  : `Showing ${selected.length} events`}
              </span>
              <p>
                {lang === "ru"
                  ? "Хорошие знакомства начинаются с «привет»."
                  : "Good connections start with hello."}
              </p>
            </div>
          </div>
        </section>
        <section className="container bottom-note">
          <div className="note-line" />
          <h2>
            {lang === "ru"
              ? "Меньше скролла. Больше встреч."
              : "Less scrolling. More connecting."}
          </h2>
          <p>
            {lang === "ru"
              ? "Заберите идеи, найдите единомышленников и сделайте следующий шаг. Увидимся на событии."
              : "Find new ideas, meet your people and take the next step. See you there."}
          </p>
        </section>
      </main>
      <Footer lang={lang} />
    </>
  );
}
