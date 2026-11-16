import Link from "next/link";
import { ArrowLeft, MapPin } from "lucide-react";
import {
  Event,
  Locale,
  topicLabels,
  formatLabels,
  money,
  eventTime,
} from "@/lib/events";
import { Header, Footer, Poster, TimeLine } from "./ui";
import { Booking } from "./booking";
export function EventDetail({
  event,
  lang,
  preview = false,
}: {
  event: Event;
  lang: Locale;
  preview?: boolean;
}) {
  const root = preview ? "/preview" : "/";
  return (
    <>
      <Header lang={lang} preview={preview} />
      {preview && (
        <aside className="preview-notice">
          {lang === "ru"
            ? "Дизайн-предпросмотр · Событие и доступность — примеры."
            : "Design preview · Sample event and availability."}
        </aside>
      )}
      <main id="main" className="container">
        <div className="breadcrumbs">
          <Link className="inline-link" href={`${root}?lang=${lang}`}>
            <ArrowLeft size={14} />
            {lang === "ru" ? "Все события" : "All events"}
          </Link>
          <span>/</span>
          <span>{topicLabels[event.topic][lang]}</span>
        </div>
        <div className="detail-hero">
          <div>
            <div className="card-labels">
              <span>
                {formatLabels[event.format][lang]} ·{" "}
                {topicLabels[event.topic][lang]}
              </span>
            </div>
            <h1>{event.title[lang]}</h1>
            <TimeLine event={event} lang={lang} />
          </div>
          <Poster event={event} large />
        </div>
        <div className="detail-grid">
          <div className="detail-content">
            <section>
              <h2>{lang === "ru" ? "О событии" : "About this event"}</h2>
              <p>{event.description[lang]}</p>
            </section>
            <section>
              <h2>{lang === "ru" ? "Программа" : "Programme"}</h2>
              <p>
                {lang === "ru"
                  ? "Время указано в часовом поясе мероприятия."
                  : "Times are shown in the event’s time zone."}{" "}
                {eventTime(event, lang)}
              </p>
              {event.program.map((item, i) => (
                <div className="schedule-row" key={i}>
                  <time>{item.time}</time>
                  <span>{item.title[lang]}</span>
                </div>
              ))}
            </section>
            <section>
              <h2>
                {lang === "ru" ? "Те, с кем встретимся" : "Meet the speakers"}
              </h2>
              {event.speakers.map((speaker) => (
                <div className="speaker" key={speaker.name}>
                  <div className="avatar" aria-hidden="true">
                    {speaker.initials}
                  </div>
                  <div>
                    <strong>{speaker.name}</strong>
                    <p>{speaker.role[lang]}</p>
                  </div>
                </div>
              ))}
            </section>
            <section>
              <h2>{lang === "ru" ? "Место встречи" : "The venue"}</h2>
              <p>
                <strong>{event.venue[lang]}</strong>
                <br />
                {lang === "ru" ? event.city : event.cityEn},{" "}
                {event.address[lang]}
              </p>
              <a
                className="inline-link"
                href={`https://www.openstreetmap.org/search?query=${encodeURIComponent(`${event.city} ${event.address.ru}`)}`}
                target="_blank"
                rel="noreferrer"
              >
                <MapPin size={16} />
                {lang === "ru" ? "Открыть карту" : "Open map"}
              </a>
            </section>
          </div>
          <aside className="booking-panel">
            <h2>{money(event.price, lang)}</h2>
            <p>
              {preview
                ? lang === "ru"
                  ? "Доступность показана для примера."
                  : "Availability is shown for illustration."
                : `${event.available} ${lang === "ru" ? "свободных мест из" : "seats available out of"} ${event.capacity}`}
            </p>
            {preview ? (
              <>
                <button disabled className="button button-accent">
                  {lang === "ru"
                    ? "Запись в предпросмотре отключена"
                    : "Booking disabled in preview"}
                </button>
                <Link className="button button-outline" href="/">
                  {lang === "ru"
                    ? "Открыть рабочий каталог"
                    : "Open live catalogue"}
                </Link>
              </>
            ) : (
              <Booking event={event} lang={lang} />
            )}
            <div className="booking-info">
              {lang === "ru"
                ? "Одно место на участника. Коллег можно записать вместе. Для платных событий резерв действует 15 минут. Отмена доступна до начала; возврат — не менее чем за 24 часа."
                : "One seat per attendee. Book colleagues together. Paid reservations last 15 minutes. Cancel before the event; refunds are available at least 24 hours in advance."}
            </div>
          </aside>
        </div>
      </main>
      <Footer lang={lang} />
    </>
  );
}
