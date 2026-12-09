'use client'
import { useRef, useState } from 'react'
import Link from 'next/link'
import { useMutation } from '@tanstack/react-query'
import { service } from '@repo/api'
import { Button } from '@repo/core'
import { useAppForm } from '@repo/core/form'
import { z } from 'zod'
import type { Event, Locale } from '@/lib/events'
import { serviceMessage } from '@/lib/service-errors'

export function Booking({ event, lang }: { event: Event; lang: Locale }) {
  const operation = useRef<{ body: string; key: string } | null>(null)
  const [message, setMessage] = useState('')
  const mutation = useMutation({
    mutationFn: async (attendees: { name: string; email: string }[]) => {
      const body = { eventId: event.id, attendees, locale: lang }
      const serialized = JSON.stringify(body)
      if (operation.current?.body !== serialized)
        operation.current = { body: serialized, key: crypto.randomUUID() }
      return service.book(body, operation.current.key)
    },
  })
  const required =
    lang === 'ru' ? 'Проверьте имя и email участника.' : 'Check the attendee name and email.'
  const form = useAppForm({
    defaultValues: { attendees: [{ name: '', email: '' }] },
    validators: {
      onSubmit: z.object({
        attendees: z
          .array(
            z.object({
              name: z.string().trim().min(2, required).max(100, required),
              email: z.email(required).max(254, required),
            }),
          )
          .min(1)
          .max(10)
          .refine(
            (rows) => new Set(rows.map((r) => r.email.trim().toLowerCase())).size === rows.length,
            lang === 'ru'
              ? 'У каждого участника должен быть свой email.'
              : 'Each attendee needs a unique email.',
          ),
      }),
    },
    onSubmit: async ({ value }) => {
      setMessage('')
      try {
        await mutation.mutateAsync(value.attendees)
      } catch (error) {
        setMessage(serviceMessage(error, lang))
      }
    },
  })
  return (
    <>
      {mutation.data ? (
        <div role="status" className="form-message">
          {lang === 'ru'
            ? 'Заявка создана. Статус и переход к оплате доступны в билете.'
            : 'Booking created. Open the ticket to check its status and pay.'}
          <Link className="button button-dark" href={`/orders/${mutation.data.id}?lang=${lang}`}>
            {lang === 'ru' ? 'Открыть билет' : 'Open ticket'}
          </Link>
        </div>
      ) : (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
        >
          <form.Field name="attendees" mode="array">
            {(field) => (
              <>
                {field.state.value.map((_, i) => (
                  <fieldset key={i} style={{ border: 0, padding: 0, margin: 0 }}>
                    <legend className="sr-only">
                      {lang === 'ru' ? `Участник ${i + 1}` : `Attendee ${i + 1}`}
                    </legend>
                    <form.AppField name={`attendees[${i}].name`}>
                      {(f) => (
                        <f.TextField
                          name={`name-${i}`}
                          label={lang === 'ru' ? 'Имя участника' : 'Attendee name'}
                          autoComplete={i === 0 ? 'name' : 'off'}
                          required
                          minLength={2}
                          maxLength={100}
                        />
                      )}
                    </form.AppField>
                    <form.AppField name={`attendees[${i}].email`}>
                      {(f) => (
                        <f.TextField
                          name={`email-${i}`}
                          label="Email"
                          type="email"
                          autoComplete={i === 0 ? 'email' : 'off'}
                          required
                          maxLength={254}
                        />
                      )}
                    </form.AppField>
                  </fieldset>
                ))}
                {field.state.meta.errors.length > 0 && (
                  <p className="field-error" role="alert">
                    {field.state.meta.errors
                      .map((e) => (typeof e === 'string' ? e : e?.message))
                      .join('. ')}
                  </p>
                )}
                {field.state.value.length < 10 && (
                  <Button
                    type="button"
                    className="text-link"
                    onClick={() => field.pushValue({ name: '', email: '' })}
                  >
                    {lang === 'ru' ? 'Добавить коллегу' : 'Add a colleague'}
                  </Button>
                )}
                {field.state.value.length > 1 && (
                  <Button
                    type="button"
                    className="text-link"
                    style={{ marginLeft: 15 }}
                    onClick={() => field.removeValue(field.state.value.length - 1)}
                  >
                    {lang === 'ru' ? 'Убрать коллегу' : 'Remove colleague'}
                  </Button>
                )}
              </>
            )}
          </form.Field>
          <form.AppForm>
            <form.SubmitButton
              disabled={mutation.isPending || event.available === 0}
              className="button button-accent"
            >
              {mutation.isPending
                ? lang === 'ru'
                  ? 'Создаём заявку…'
                  : 'Booking…'
                : lang === 'ru'
                  ? 'Забронировать место'
                  : 'Book a seat'}
            </form.SubmitButton>
          </form.AppForm>
          <p style={{ fontSize: 12, marginTop: 12 }}>
            <Link
              className="inline-link"
              href={`/account?lang=${lang}&next=${encodeURIComponent('/events/' + event.slug + '?lang=' + lang)}`}
            >
              {lang === 'ru' ? 'Перед записью войдите в аккаунт' : 'Sign in before booking'}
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
  )
}
