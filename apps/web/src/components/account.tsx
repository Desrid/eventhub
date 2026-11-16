"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Event, Locale } from "@/lib/events";
import { money, eventDate, eventTime } from "@/lib/events";
export type Order = {
  id: string;
  eventId: string;
  status: string;
  total: number;
  expiresAt: string;
  createdAt: string;
  checkoutUrl: string | null;
  event: Event;
  attendees: { id: string; name: string; email: string; status: string }[];
};
type User = { id: string; name: string; email: string; role: string };
export const statusLabels: Record<string, { ru: string; en: string }> = {
  held: { ru: "Ожидает оплаты", en: "Awaiting payment" },
  confirmed: { ru: "Вы идёте", en: "You’re going" },
  expired: { ru: "Резерв истёк", en: "Reservation expired" },
  canceled: { ru: "Отменено", en: "Canceled" },
  refund_pending: { ru: "Возврат в обработке", en: "Refund processing" },
  refunded: { ru: "Деньги возвращены", en: "Refunded" },
};
export async function api(path: string, options?: RequestInit) {
  const r = await fetch("/api/service/" + path, options);
  const d = await r.json();
  if (!r.ok)
    throw Object.assign(new Error(d.message || d.code), { status: r.status });
  return d;
}
export function Account({ lang, next }: { lang: Locale; next?: string }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null),
    [loading, setLoading] = useState(true),
    [register, setRegister] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [orders, setOrders] = useState<Order[]>([]);
  async function refresh() {
    try {
      const d = await api("auth/me");
      setUser(d.user);
      setOrders((await api("orders")).items);
    } catch (e) {
      if ((e as { status?: number }).status !== 401)
        setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void refresh();
  }, []);
  async function submit(form: FormData) {
    setBusy(true);
    setError("");
    try {
      await api("auth/" + (register ? "register" : "login"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(form)),
      });
      await refresh();
      if (next?.startsWith("/") && !next.startsWith("//")) router.push(next);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function logout() {
    try {
      await api("auth/logout", { method: "POST" });
      setUser(null);
      setOrders([]);
    } catch (e) {
      setError((e as Error).message);
    }
  }
  return (
    <div className="account-layout">
      {loading ? (
        <p role="status">
          {lang === "ru" ? "Загружаем ваш аккаунт…" : "Loading your account…"}
        </p>
      ) : user ? (
        <>
          <h1>
            {lang === "ru" ? `Привет, ${user.name}` : `Hello, ${user.name}`}
          </h1>
          <p>{user.email}</p>
          <div style={{ display: "flex", gap: 20, marginBlock: 24 }}>
            {user.role !== "participant" && (
              <Link className="inline-link" href={`/organizer?lang=${lang}`}>
                {lang === "ru" ? "Кабинет организатора" : "Organizer workspace"}
              </Link>
            )}
            <button className="text-link" onClick={logout}>
              {lang === "ru" ? "Выйти" : "Sign out"}
            </button>
          </div>
          <h2>{lang === "ru" ? "Ваши билеты" : "Your tickets"}</h2>
          {orders.length ? (
            orders.map((o) => <OrderRow key={o.id} order={o} lang={lang} />)
          ) : (
            <div className="form-panel">
              <p>
                {lang === "ru"
                  ? "Здесь появятся события, на которые вы записались."
                  : "Your booked events will appear here."}
              </p>
              <Link className="button button-dark" href={`/?lang=${lang}`}>
                {lang === "ru" ? "Выбрать событие" : "Explore events"}
              </Link>
            </div>
          )}
        </>
      ) : (
        <>
          <h1>
            {lang === "ru"
              ? register
                ? "Давайте знакомиться"
                : "Ваши встречи — ближе"
              : register
                ? "Let’s meet"
                : "Your next connection is closer"}
          </h1>
          <p>
            {lang === "ru"
              ? "Войдите, чтобы записываться на события и управлять билетами."
              : "Sign in to book events and manage your tickets."}
          </p>
          <form
            className="form-panel"
            onSubmit={(e) => {
              e.preventDefault();
              void submit(new FormData(e.currentTarget));
            }}
          >
            {register && (
              <label>
                {lang === "ru" ? "Ваше имя" : "Your name"}
                <input
                  name="name"
                  autoComplete="name"
                  required
                  minLength={2}
                  maxLength={100}
                />
              </label>
            )}
            <label>
              Email
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
              />
            </label>
            <label>
              {lang === "ru" ? "Пароль" : "Password"}
              <input
                name="password"
                type="password"
                autoComplete={register ? "new-password" : "current-password"}
                required
                minLength={10}
                maxLength={128}
              />
            </label>
            <p style={{ fontSize: 12, color: "var(--muted)" }}>
              {lang === "ru"
                ? "Не менее 10 символов."
                : "At least 10 characters."}
            </p>
            <button disabled={busy} className="button button-dark">
              {busy
                ? lang === "ru"
                  ? "Подождите…"
                  : "Please wait…"
                : lang === "ru"
                  ? register
                    ? "Создать аккаунт"
                    : "Войти"
                  : register
                    ? "Create account"
                    : "Sign in"}
            </button>
          </form>
          <button
            className="text-link"
            onClick={() => {
              setRegister(!register);
              setError("");
            }}
          >
            {lang === "ru"
              ? register
                ? "Уже есть аккаунт? Войти"
                : "Первый раз здесь? Создать аккаунт"
              : register
                ? "Already have an account? Sign in"
                : "New here? Create an account"}
          </button>
        </>
      )}
      {error && (
        <p className="form-message form-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
export function OrderRow({ order: o, lang }: { order: Order; lang: Locale }) {
  return (
    <article className="order-row">
      <span className="status-badge">
        {statusLabels[o.status]?.[lang] || o.status}
      </span>
      <h3>{o.event.title[lang]}</h3>
      <p>
        {eventDate(o.event, lang, true)} ·{" "}
        {lang === "ru" ? o.event.city : o.event.cityEn}
        <br />
        {o.attendees.length} {lang === "ru" ? "участников" : "attendees"} ·{" "}
        {money(o.total, lang)}
      </p>
      <Link
        className="button button-outline"
        href={`/orders/${o.id}?lang=${lang}`}
      >
        {lang === "ru" ? "Открыть билет" : "Open ticket"}
      </Link>
    </article>
  );
}
export function OrderDetails({ id, lang }: { id: string; lang: Locale }) {
  const [order, setOrder] = useState<Order | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [now, setNow] = useState(Date.now());
  useEffect(() => {
    let live = true;
    const load = () =>
      api("orders/" + id)
        .then((o) => {
          if (live) {
            setOrder(o);
            setError("");
          }
        })
        .catch((e) => {
          if (live) setError(e.message);
        });
    void load();
    const poll = setInterval(load, 4000),
      clock = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      live = false;
      clearInterval(poll);
      clearInterval(clock);
    };
  }, [id]);
  async function cancel() {
    if (
      !confirm(
        lang === "ru"
          ? "Отменить запись для всех участников заказа?"
          : "Cancel booking for everyone in this order?",
      )
    )
      return;
    setBusy(true);
    try {
      setOrder(await api(`orders/${id}/cancel`, { method: "POST" }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const seconds = order
    ? Math.max(0, Math.floor((Date.parse(order.expiresAt) - now) / 1000))
    : 0;
  return (
    <div className="account-layout">
      <Link className="inline-link" href={`/account?lang=${lang}`}>
        {lang === "ru" ? "Мои билеты" : "My tickets"}
      </Link>
      {order ? (
        <>
          <h1>{order.event.title[lang]}</h1>
          <p className="status-badge" role="status">
            {statusLabels[order.status]?.[lang] || order.status}
          </p>
          {order.status === "held" && seconds > 0 && (
            <p>
              {lang === "ru" ? "Время на оплату:" : "Time left to pay:"}{" "}
              <strong>
                {Math.floor(seconds / 60)}:
                {String(seconds % 60).padStart(2, "0")}
              </strong>
            </p>
          )}
          <div className="form-panel">
            <p>
              {eventDate(order.event, lang, true)} ·{" "}
              {eventTime(order.event, lang)}
            </p>
            <strong>{money(order.total, lang)}</strong>
            {order.attendees.map((a) => (
              <p key={a.id}>
                {a.name} · {a.email}
              </p>
            ))}
            {order.status === "held" &&
              seconds > 0 &&
              (order.checkoutUrl ? (
                <a className="button button-accent" href={order.checkoutUrl}>
                  {lang === "ru" ? "Перейти к оплате" : "Proceed to payment"}
                </a>
              ) : (
                <p role="status">
                  {lang === "ru"
                    ? "Готовим безопасную страницу оплаты. Статус обновится автоматически."
                    : "Preparing the payment page. Status refreshes automatically."}
                </p>
              ))}
            {["held", "confirmed"].includes(order.status) && (
              <button
                className="button button-outline"
                disabled={busy}
                onClick={cancel}
              >
                {lang === "ru" ? "Отменить запись" : "Cancel booking"}
              </button>
            )}
          </div>
          {order.status === "refund_pending" && (
            <p className="form-message">
              {lang === "ru"
                ? "Места уже освобождены. Возврат выполняется автоматически; статус обновится здесь."
                : "Seats are already available to others. Your refund is processing automatically."}
            </p>
          )}
        </>
      ) : (
        !error && (
          <p role="status">
            {lang === "ru" ? "Загружаем билет…" : "Loading ticket…"}
          </p>
        )
      )}
      {error && (
        <p className="form-message form-error" role="alert">
          {error}{" "}
          <Link href={`/account?lang=${lang}`}>
            {lang === "ru" ? "Войти в аккаунт" : "Sign in"}
          </Link>
        </p>
      )}
    </div>
  );
}
