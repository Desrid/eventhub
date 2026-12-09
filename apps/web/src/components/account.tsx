'use client'
import { Button, ConfirmDialog } from '@repo/core'
import { useAppForm } from '@repo/core/form'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { queries } from '@repo/api/query'
import { service, ApiError, type Order } from '@repo/api'
import { z } from 'zod'
import type { Route } from 'next'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { Locale } from '@/lib/events'
import { money, eventDate, eventTime } from '@/lib/events'
import { serviceMessage } from '@/lib/service-errors'
const statusLabels: Record<string, { ru: string; en: string }> = {
  held: { ru: 'Ожидает оплаты', en: 'Awaiting payment' },
  confirmed: { ru: 'Вы идёте', en: 'You’re going' },
  expired: { ru: 'Резерв истёк', en: 'Reservation expired' },
  canceled: { ru: 'Отменено', en: 'Canceled' },
  refund_pending: { ru: 'Возврат в обработке', en: 'Refund processing' },
  refunded: { ru: 'Деньги возвращены', en: 'Refunded' },
}
export function Account({ lang, next }: { lang: Locale; next?: string }) {
  const router = useRouter()
  const client = useQueryClient()
  const session = useQuery(queries.session())
  const user = session.error ? null : session.data?.user
  const ordersQuery = useQuery({ ...queries.orders(), enabled: !!user })
  const orders = ordersQuery.data?.items ?? []
  const loading = session.isPending
  const [register, setRegister] = useState(false)
  const [error, setError] = useState('')
  const errorMessage =
    error ||
    (session.error instanceof ApiError && session.error.status === 401
      ? ''
      : serviceMessage(session.error, lang)) ||
    serviceMessage(ordersQuery.error, lang)
  const auth = useMutation({
    mutationFn: async (value: { name: string; email: string; password: string }) =>
      register ? service.register(value) : service.login(value),
  })
  const busy = auth.isPending
  const form = useAppForm({
    defaultValues: { name: '', email: '', password: '' },
    validators: {
      onSubmit: z.object({
        name: register
          ? z
              .string()
              .min(2, lang === 'ru' ? 'Введите имя от 2 символов.' : 'Enter at least 2 characters.')
              .max(100)
          : z.string(),
        email: z
          .email(lang === 'ru' ? 'Введите корректный email.' : 'Enter a valid email.')
          .max(254),
        password: z
          .string()
          .min(
            10,
            lang === 'ru'
              ? 'Пароль должен содержать не менее 10 символов.'
              : 'Use at least 10 characters.',
          )
          .max(128),
      }),
    },
    onSubmit: async ({ value }) => {
      setError('')
      try {
        const result = await auth.mutateAsync(value)
        client.setQueryData(['session'], result)
        await client.invalidateQueries({ queryKey: ['orders'] })
        if (next?.startsWith('/') && !next.startsWith('//')) router.push(next as Route)
      } catch (e) {
        setError(serviceMessage(e, lang))
      }
    },
  })
  async function logout() {
    try {
      await service.logout()
      await client.cancelQueries()
      client.setQueryData(['session'], { user: null })
      client.removeQueries({ predicate: (query) => query.queryKey[0] !== 'session' })
    } catch (e) {
      setError(serviceMessage(e, lang))
    }
  }
  return (
    <div className="account-layout">
      {loading ? (
        <p role="status">{lang === 'ru' ? 'Загружаем ваш аккаунт…' : 'Loading your account…'}</p>
      ) : user ? (
        <>
          <h1>{lang === 'ru' ? `Привет, ${user.name}` : `Hello, ${user.name}`}</h1>
          <p>{user.email}</p>
          <div style={{ display: 'flex', gap: 20, marginBlock: 24 }}>
            {user.role !== 'participant' && (
              <Link className="inline-link" href={`/organizer?lang=${lang}`}>
                {lang === 'ru' ? 'Кабинет организатора' : 'Organizer workspace'}
              </Link>
            )}
            <Button className="text-link" onClick={logout}>
              {lang === 'ru' ? 'Выйти' : 'Sign out'}
            </Button>
          </div>
          <h2>{lang === 'ru' ? 'Ваши билеты' : 'Your tickets'}</h2>
          {ordersQuery.isPending ? (
            <p role="status">{lang === 'ru' ? 'Загружаем билеты…' : 'Loading tickets…'}</p>
          ) : ordersQuery.isError ? null : orders.length ? (
            orders.map((o) => <OrderRow key={o.id} order={o} lang={lang} />)
          ) : (
            <div className="form-panel">
              <p>
                {lang === 'ru'
                  ? 'Здесь появятся события, на которые вы записались.'
                  : 'Your booked events will appear here.'}
              </p>
              <Link className="button button-dark" href={`/?lang=${lang}`}>
                {lang === 'ru' ? 'Выбрать событие' : 'Explore events'}
              </Link>
            </div>
          )}
        </>
      ) : (
        <>
          <h1>
            {lang === 'ru'
              ? register
                ? 'Давайте знакомиться'
                : 'Ваши встречи — ближе'
              : register
                ? 'Let’s meet'
                : 'Your next connection is closer'}
          </h1>
          <p>
            {lang === 'ru'
              ? 'Войдите, чтобы записываться на события и управлять билетами.'
              : 'Sign in to book events and manage your tickets.'}
          </p>
          <form
            noValidate
            className="form-panel"
            onSubmit={(e) => {
              e.preventDefault()
              void form.handleSubmit()
            }}
          >
            {register && (
              <form.AppField name="name">
                {(field) => (
                  <field.TextField
                    label={lang === 'ru' ? 'Ваше имя' : 'Your name'}
                    autoComplete="name"
                    required
                    minLength={2}
                    maxLength={100}
                  />
                )}
              </form.AppField>
            )}
            <form.AppField name="email">
              {(field) => (
                <field.TextField
                  label="Email"
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={254}
                />
              )}
            </form.AppField>
            <form.AppField name="password">
              {(field) => (
                <field.TextField
                  label={lang === 'ru' ? 'Пароль' : 'Password'}
                  type="password"
                  autoComplete={register ? 'new-password' : 'current-password'}
                  required
                  minLength={10}
                  maxLength={128}
                />
              )}
            </form.AppField>
            <p style={{ fontSize: 12, color: 'var(--muted)' }}>
              {lang === 'ru' ? 'Не менее 10 символов.' : 'At least 10 characters.'}
            </p>
            <form.AppForm>
              <form.SubmitButton disabled={busy} className="button button-dark">
                {busy
                  ? lang === 'ru'
                    ? 'Подождите…'
                    : 'Please wait…'
                  : lang === 'ru'
                    ? register
                      ? 'Создать аккаунт'
                      : 'Войти'
                    : register
                      ? 'Create account'
                      : 'Sign in'}
              </form.SubmitButton>
            </form.AppForm>
          </form>
          <Button
            className="text-link"
            onClick={() => {
              setRegister(!register)
              setError('')
            }}
          >
            {lang === 'ru'
              ? register
                ? 'Уже есть аккаунт? Войти'
                : 'Первый раз здесь? Создать аккаунт'
              : register
                ? 'Already have an account? Sign in'
                : 'New here? Create an account'}
          </Button>
        </>
      )}
      {errorMessage && (
        <p className="form-message form-error" role="alert">
          {errorMessage}
        </p>
      )}
    </div>
  )
}
function OrderRow({ order: o, lang }: { order: Order; lang: Locale }) {
  return (
    <article className="order-row">
      <span className="status-badge">{statusLabels[o.status]?.[lang] || o.status}</span>
      <h3>{o.event.title[lang]}</h3>
      <p>
        {eventDate(o.event, lang, true)} · {lang === 'ru' ? o.event.city : o.event.cityEn}
        <br />
        {o.attendees.length} {lang === 'ru' ? 'участников' : 'attendees'} · {money(o.total, lang)}
      </p>
      <Link className="button button-outline" href={`/orders/${o.id}?lang=${lang}`}>
        {lang === 'ru' ? 'Открыть билет' : 'Open ticket'}
      </Link>
    </article>
  )
}
export function OrderDetails({ id, lang }: { id: string; lang: Locale }) {
  const client = useQueryClient()
  const query = useQuery(queries.order(id))
  const order = query.data
  const [now, setNow] = useState(0)
  const mutation = useMutation({
    mutationFn: () => service.cancel(id),
    onSuccess: async (result) => {
      client.setQueryData(['orders', id], result)
      await client.invalidateQueries({ queryKey: ['orders'] })
    },
  })
  const busy = mutation.isPending
  const errorMessage = serviceMessage(query.error, lang) || serviceMessage(mutation.error, lang)
  useEffect(() => {
    const tick = () => setNow(Date.now())
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [])
  const seconds = order ? Math.max(0, Math.floor((Date.parse(order.expiresAt) - now) / 1000)) : 0
  return (
    <div className="account-layout">
      <Link className="inline-link" href={`/account?lang=${lang}`}>
        {lang === 'ru' ? 'Мои билеты' : 'My tickets'}
      </Link>
      {order ? (
        <>
          <h1>{order.event.title[lang]}</h1>
          <p className="status-badge" role="status">
            {statusLabels[order.status]?.[lang] || order.status}
          </p>
          {order.status === 'held' && seconds > 0 && (
            <p>
              {lang === 'ru' ? 'Время на оплату:' : 'Time left to pay:'}{' '}
              <strong>
                {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
              </strong>
            </p>
          )}
          <div className="form-panel">
            <p>
              {eventDate(order.event, lang, true)} · {eventTime(order.event, lang)}
            </p>
            <strong>{money(order.total, lang)}</strong>
            {order.attendees.map((a) => (
              <p key={a.id}>
                {a.name} · {a.email}
              </p>
            ))}
            {order.status === 'held' &&
              seconds > 0 &&
              (order.checkoutUrl ? (
                <a className="button button-accent" href={order.checkoutUrl}>
                  {lang === 'ru' ? 'Перейти к оплате' : 'Proceed to payment'}
                </a>
              ) : (
                <p role="status">
                  {lang === 'ru'
                    ? 'Готовим безопасную страницу оплаты. Статус обновится автоматически.'
                    : 'Preparing the payment page. Status refreshes automatically.'}
                </p>
              ))}
            {['held', 'confirmed'].includes(order.status) && (
              <ConfirmDialog
                disabled={busy}
                title={lang === 'ru' ? 'Отменить запись?' : 'Cancel booking?'}
                description={
                  lang === 'ru'
                    ? 'Запись будет отменена для всех участников заказа.'
                    : 'This cancels the booking for everyone in the order.'
                }
                confirmLabel={lang === 'ru' ? 'Да, отменить' : 'Yes, cancel'}
                cancelLabel={lang === 'ru' ? 'Сохранить запись' : 'Keep booking'}
                onConfirm={() => mutation.mutate()}
              >
                {busy
                  ? lang === 'ru'
                    ? 'Отменяем…'
                    : 'Canceling…'
                  : lang === 'ru'
                    ? 'Отменить запись'
                    : 'Cancel booking'}
              </ConfirmDialog>
            )}
          </div>
          {order.status === 'refund_pending' && (
            <p className="form-message">
              {lang === 'ru'
                ? 'Места уже освобождены. Возврат выполняется автоматически; статус обновится здесь.'
                : 'Seats are already available to others. Your refund is processing automatically.'}
            </p>
          )}
        </>
      ) : (
        !errorMessage && (
          <p role="status">{lang === 'ru' ? 'Загружаем билет…' : 'Loading ticket…'}</p>
        )
      )}
      {errorMessage && (
        <p className="form-message form-error" role="alert">
          {errorMessage}{' '}
          <Link href={`/account?lang=${lang}`}>
            {lang === 'ru' ? 'Войти в аккаунт' : 'Sign in'}
          </Link>
        </p>
      )}
    </div>
  )
}
