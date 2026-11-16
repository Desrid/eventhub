"use client";
import { useState, useRef } from "react";
import Link from "next/link";
import type { Event, Locale } from "@/lib/events";
export function Booking({ event, lang }: { event: Event; lang: Locale }) {
  const operation = useRef<{ body: string; key: string } | null>(null);
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [order, setOrder] = useState<string | null>(null),
    [rows, setRows] = useState(1);
  async function submit(form: FormData) {
    setBusy(true);
    setMessage("");
    try {
      const attendees = Array.from({ length: rows }, (_, i) => ({
        name: form.get(`name-${i}`),
        email: form.get(`email-${i}`),
      }));
      const requestBody = JSON.stringify({
        eventId: event.id,
        attendees,
        locale: lang,
      });
      if (operation.current?.body !== requestBody)
        operation.current = { body: requestBody, key: crypto.randomUUID() };
      const result = await fetch("/api/service/registrations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": operation.current.key,
        },
        body: requestBody,
      });
      const body = await result.json();
      if (!result.ok)
        throw new Error(body.message || body.code || "Registration failed");
      setOrder(body.id);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Connection error");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {order ? (
        <div role="status" className="form-message">
          {lang === "ru"
            ? "Заявка создана. Статус и переход к оплате доступны в билете."
            : "Booking created. Open the ticket to check its status and pay."}
          <Link
            className="button button-dark"
            href={`/orders/${order}?lang=${lang}`}
          >
            {lang === "ru" ? "Открыть билет" : "Open ticket"}
          </Link>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submit(new FormData(e.currentTarget));
          }}
        >
          {Array.from({ length: rows }, (_, i) => (
            <fieldset key={i} style={{ border: 0, padding: 0, margin: 0 }}>
              <legend className="sr-only">
                {lang === "ru" ? `Участник ${i + 1}` : `Attendee ${i + 1}`}
              </legend>
              <label>
                {lang === "ru" ? "Имя участника" : "Attendee name"}
                <input
                  name={`name-${i}`}
                  autoComplete={i === 0 ? "name" : "off"}
                  required
                  minLength={2}
                  maxLength={100}
                />
              </label>
              <label>
                Email
                <input
                  type="email"
                  name={`email-${i}`}
                  autoComplete={i === 0 ? "email" : "off"}
                  required
                  maxLength={254}
                />
              </label>
            </fieldset>
          ))}
          {rows < 10 && (
            <button
              type="button"
              className="text-link"
              onClick={() => setRows(rows + 1)}
            >
              {lang === "ru" ? "Добавить коллегу" : "Add a colleague"}
            </button>
          )}
          {rows > 1 && (
            <button
              type="button"
              className="text-link"
              style={{ marginLeft: 15 }}
              onClick={() => setRows(rows - 1)}
            >
              {lang === "ru" ? "Убрать коллегу" : "Remove colleague"}
            </button>
          )}
          <button
            disabled={busy || event.available === 0}
            className="button button-accent"
            type="submit"
          >
            {busy
              ? lang === "ru"
                ? "Создаём заявку…"
                : "Booking…"
              : lang === "ru"
                ? "Забронировать место"
                : "Book a seat"}
          </button>
          <p style={{ fontSize: 12, marginTop: 12 }}>
            <Link
              className="inline-link"
              href={`/account?lang=${lang}&next=${encodeURIComponent("/events/" + event.slug + "?lang=" + lang)}`}
            >
              {lang === "ru"
                ? "Перед записью войдите в аккаунт"
                : "Sign in before booking"}
            </Link>
          </p>
        </form>
      )}
      {message && (
        <p className="form-message form-error" role="alert">
          {message}
        </p>
      )}
    </>
  );
}
