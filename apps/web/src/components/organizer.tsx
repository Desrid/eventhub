"use client";
import { useState, useEffect } from "react";
import type { Event, Locale } from "@/lib/events";
import { api } from "./account";
type ManagedEvent = {
  id: string;
  content: Event;
  occupied: number;
  capacity: number;
  capacityConflict: boolean;
};
type Attendee = { id: string; name: string; email: string; status: string };
export function Organizer({ lang }: { lang: Locale }) {
  const [events, setEvents] = useState<ManagedEvent[]>([]),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true);
  useEffect(() => {
    api("organizer/events")
      .then((d) => setEvents(d.items))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);
  return (
    <>
      <h1>{lang === "ru" ? "Ваши события" : "Your events"}</h1>
      <p>
        {lang === "ru"
          ? "Участники и заявки — здесь. Программа, публикация и вместимость — в Битриксе."
          : "Attendees and bookings are here. Edit the programme, publishing and capacity in Bitrix."}
      </p>
      {loading && (
        <p role="status">
          {lang === "ru" ? "Загружаем события…" : "Loading events…"}
        </p>
      )}
      {error && (
        <p role="alert" className="form-message form-error">
          {error}
        </p>
      )}
      {!loading && !error && events.length === 0 && (
        <p>
          {lang === "ru"
            ? "У вас пока нет мероприятий."
            : "No events assigned to you yet."}
        </p>
      )}
      {events.map((e) => (
        <EventParticipants key={e.id} event={e} lang={lang} />
      ))}
    </>
  );
}
function EventParticipants({
  event: e,
  lang,
}: {
  event: ManagedEvent;
  lang: Locale;
}) {
  const [data, setData] = useState<{
      items: Attendee[];
      page: number;
      total: number;
    } | null>(null),
    [error, setError] = useState(""),
    [q, setQ] = useState(""),
    [query, setQuery] = useState(""),
    [page, setPage] = useState(1);
  useEffect(() => {
    let live = true;
    api(
      `organizer/events/${e.id}/attendees?q=${encodeURIComponent(query)}&page=${page}`,
    )
      .then((d) => {
        if (live) {
          setData(d);
          setError("");
        }
      })
      .catch((e) => {
        if (live) setError(e.message);
      });
    return () => {
      live = false;
    };
  }, [e.id, page, query]);
  return (
    <section className="organizer-event">
      <h2>{e.content.title[lang]}</h2>
      <p>
        {e.occupied} / {e.capacity}{" "}
        {lang === "ru" ? "мест занято" : "seats occupied"}
      </p>
      {e.capacityConflict && (
        <p className="form-message form-error">
          {lang === "ru"
            ? "Вместимость меньше занятого количества. Новая запись закрыта. Проверьте вместимость в Битриксе."
            : "Capacity is below current occupancy. New bookings are blocked. Review capacity in Bitrix."}
        </p>
      )}
      <form
        className="filter-form"
        onSubmit={(ev) => {
          ev.preventDefault();
          setPage(1);
          setQuery(q);
        }}
      >
        <label className="search-field">
          <span className="sr-only">
            {lang === "ru" ? "Поиск участников" : "Find attendees"}
          </span>
          <input
            placeholder={
              lang === "ru"
                ? "Имя или email участника"
                : "Attendee name or email"
            }
            value={q}
            onChange={(ev) => setQ(ev.target.value)}
          />
        </label>
        <button className="button button-dark">
          {lang === "ru" ? "Найти" : "Search"}
        </button>
        <a
          className="button button-outline"
          href={`/api/service/organizer/events/${e.id}/attendees.csv?q=${encodeURIComponent(query)}`}
        >
          {lang === "ru" ? "Скачать CSV" : "Export CSV"}
        </a>
      </form>
      {error && <p role="alert">{error}</p>}
      {data && (
        <>
          <div className="table-wrap">
            <table className="data-table">
              <caption className="sr-only">
                {lang === "ru" ? "Участники мероприятия" : "Event attendees"}
              </caption>
              <thead>
                <tr>
                  <th>{lang === "ru" ? "Имя" : "Name"}</th>
                  <th>Email</th>
                  <th>{lang === "ru" ? "Статус" : "Status"}</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((a) => (
                  <tr key={a.id}>
                    <td>{a.name}</td>
                    <td>{a.email}</td>
                    <td>
                      {(
                        {
                          held: { ru: "Резерв", en: "Held" },
                          confirmed: { ru: "Подтверждён", en: "Confirmed" },
                          canceled: { ru: "Отменён", en: "Canceled" },
                          expired: { ru: "Резерв истёк", en: "Expired" },
                        } as Record<string, { ru: string; en: string }>
                      )[a.status]?.[lang] || a.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            {lang === "ru" ? "Всего:" : "Total:"} {data.total}
          </p>
          <div style={{ display: "flex", gap: 12 }}>
            <button
              className="button button-outline"
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
            >
              {lang === "ru" ? "Назад" : "Previous"}
            </button>
            <button
              className="button button-outline"
              disabled={page * 50 >= data.total}
              onClick={() => setPage(page + 1)}
            >
              {lang === "ru" ? "Далее" : "Next"}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
