import Link from "next/link";
import { LanguageSwitch } from "./language-switch";
import {
  ArrowUpRight,
  ArrowRight,
  MapPin,
  CalendarDays,
  MoveUpRight,
} from "lucide-react";
import {
  Event,
  Locale,
  eventDate,
  eventTime,
  money,
  topicLabels,
  formatLabels,
} from "@/lib/events";
export function Header({
  lang,
  preview = false,
}: {
  lang: Locale;
  preview?: boolean;
}) {
  const root = preview ? "/preview" : "/";
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link
          href={`${root}?lang=${lang}`}
          className="wordmark"
          aria-label="EventHub"
        >
          eventhub
          <span className="brand-dot" />
        </Link>
        <nav
          aria-label={lang === "ru" ? "Основная навигация" : "Main navigation"}
        >
          <Link className="nav-current" href={`${root}?lang=${lang}`}>
            {lang === "ru" ? "События" : "Events"}
          </Link>
          <Link href={`/account?lang=${lang}`}>
            {lang === "ru" ? "Мои билеты" : "My tickets"}
          </Link>
        </nav>
        <div className="header-actions">
          <LanguageSwitch lang={lang} />
          <Link
            href={`/account?lang=${lang}`}
            className="button button-small button-dark"
          >
            {lang === "ru" ? "Кабинет" : "Account"}
            <ArrowUpRight size={16} />
          </Link>
        </div>
      </div>
    </header>
  );
}
export function Footer({ lang }: { lang: Locale }) {
  return (
    <footer className="container footer">
      <Link className="wordmark" href="/">
        eventhub
        <span className="brand-dot" />
      </Link>
      <p>
        {lang === "ru"
          ? "Встречи, после которых что-то меняется."
          : "Meetings that move you forward."}
      </p>
      <span>© 2026 EventHub</span>
    </footer>
  );
}
export function Poster({
  event,
  large = false,
}: {
  event: Event;
  large?: boolean;
}) {
  return (
    <div
      className={`poster poster-${event.cover}${large ? " poster-large" : ""}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 600 360" preserveAspectRatio="xMidYMid slice">
        <defs>
          <pattern
            id={`pattern-${event.id}`}
            width="28"
            height="28"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 28 0 L 0 0 0 28"
              fill="none"
              stroke="currentColor"
              strokeWidth=".65"
              opacity=".25"
            />
          </pattern>
        </defs>
        <rect width="600" height="360" fill={`url(#pattern-${event.id})`} />
        {event.cover === "orbit" ? (
          <g transform="translate(355 180) rotate(-27)">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <ellipse
                key={n}
                rx={105 + n * 8}
                ry={35 + n * 12}
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                transform={`rotate(${n * 12})`}
              />
            ))}
          </g>
        ) : event.cover === "type" ? (
          <g fill="currentColor">
            <path d="M210 72h55v210h-55zM285 72h55v210h-55zM360 72h55v210h-55z" />
            <circle cx="265" cy="177" r="50" />
            <circle cx="415" cy="177" r="50" />
          </g>
        ) : event.cover === "blocks" ? (
          <g fill="none" stroke="currentColor" strokeWidth="2.5">
            {[0, 1, 2, 3, 4].map((n) => (
              <rect
                key={n}
                x={220 + n * 17}
                y={40 + n * 28}
                width="160"
                height="160"
                rx="65"
                transform={`rotate(${n * 12} 300 180)`}
              />
            ))}
          </g>
        ) : event.cover === "nodes" ? (
          <g fill="none" stroke="currentColor" strokeWidth="2">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((n) => (
              <path
                key={n}
                d={`M80 ${70 + n * 32} C240 ${330 - n * 20},350 ${20 + n * 25},540 ${80 + n * 32}`}
              />
            ))}
            <circle cx="300" cy="180" r="64" fill="currentColor" />
            <circle cx="300" cy="180" r="24" className="node-hole" />
          </g>
        ) : event.cover === "wave" ? (
          <g fill="none" stroke="currentColor" strokeWidth="2">
            {Array.from({ length: 18 }, (_, n) => (
              <path
                key={n}
                d={`M-20 ${80 + n * 13} Q130 ${-30 + n * 12} 300 ${150 + n * 8} T640 ${80 + n * 13}`}
              />
            ))}
          </g>
        ) : (
          <g fill="none" stroke="currentColor" strokeWidth="2.4">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((n) => (
              <path
                key={n}
                d={`M${170 + n * 25} 55 L${350 + n * 12} 160 L${350 + n * 12} 300 L${170 + n * 25} 195 Z`}
              />
            ))}
          </g>
        )}
      </svg>
      <span className="poster-caption">
        {event.topic === "development"
          ? "build what’s next."
          : event.topic === "design"
            ? "make it matter."
            : event.topic === "product"
              ? "people. then product."
              : "less hype. more impact."}
      </span>
      <MoveUpRight className="poster-arrow" size={24} />
    </div>
  );
}
export function EventCard({
  event,
  lang,
  preview = false,
}: {
  event: Event;
  lang: Locale;
  preview?: boolean;
}) {
  return (
    <article className="event-card">
      <Link
        className="card-main"
        href={`${preview ? "/preview" : ""}/events/${event.slug}?lang=${lang}`}
      >
        <Poster event={event} />
        <div className="card-content">
          <div className="card-labels">
            <span>{formatLabels[event.format][lang]}</span>
            <span className="topic-label">
              {topicLabels[event.topic][lang]}
            </span>
          </div>
          <h3>{event.title[lang]}</h3>
          <div className="event-meta">
            <span>
              <CalendarDays size={15} />
              {eventDate(event, lang)}
            </span>
            <span>
              <MapPin size={15} />
              {lang === "ru" ? event.city : event.cityEn}
            </span>
          </div>
          <div className="card-ticket">
            <strong>{money(event.price, lang)}</strong>
            <span
              className={
                event.available === 0
                  ? "sold-out"
                  : event.available < 15
                    ? "few-seats"
                    : "seat-count"
              }
            >
              {event.available === 0
                ? lang === "ru"
                  ? "Мест нет"
                  : "Sold out"
                : preview
                  ? lang === "ru"
                    ? "Пример доступности"
                    : "Sample availability"
                  : `${event.available} ${lang === "ru" ? "мест" : "seats"}`}
            </span>
            <ArrowUpRight size={20} />
          </div>
        </div>
      </Link>
    </article>
  );
}
export function TimeLine({ event, lang }: { event: Event; lang: Locale }) {
  return (
    <div className="event-meta">
      <span>
        <CalendarDays size={17} />
        {eventDate(event, lang, true)} · {eventTime(event, lang)}
      </span>
      <span>
        <MapPin size={17} />
        {lang === "ru" ? event.city : event.cityEn}
      </span>
    </div>
  );
}
export function Empty({
  lang,
  error = false,
}: {
  lang: Locale;
  error?: boolean;
}) {
  return (
    <div className="empty-state">
      <h2>
        {error
          ? lang === "ru"
            ? "Не удалось загрузить события"
            : "Events could not be loaded"
          : lang === "ru"
            ? "Пока ничего не нашлось"
            : "No events found"}
      </h2>
      <p>
        {error
          ? lang === "ru"
            ? "Попробуйте обновить страницу чуть позже. Ваши билеты сохранятся."
            : "Try refreshing this page later. Your tickets are safe."
          : lang === "ru"
            ? "Попробуйте другой город, тему или уберите часть фильтров."
            : "Try a different city, topic or fewer filters."}
      </p>
      <Link className="button button-dark" href={error ? "/" : "?"}>
        {lang === "ru"
          ? error
            ? "Попробовать снова"
            : "Сбросить фильтры"
          : error
            ? "Try again"
            : "Clear filters"}
        <ArrowRight size={17} />
      </Link>
      {error && (
        <Link className="text-link" href="/preview">
          {lang === "ru"
            ? "Посмотреть дизайн-предпросмотр"
            : "Explore the design preview"}
        </Link>
      )}
    </div>
  );
}
