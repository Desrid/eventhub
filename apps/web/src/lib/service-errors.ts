import { ZodError } from 'zod'
import type { Locale } from './events'
export function serviceMessage(error: unknown, lang: Locale): string {
  if (!error) return ''
  if (error instanceof ZodError)
    return lang === 'ru'
      ? 'Сервис вернул некорректный ответ. Попробуйте ещё раз.'
      : 'The service returned an invalid response. Please try again.'
  return error instanceof Error
    ? error.message
    : lang === 'ru'
      ? 'Не удалось связаться с сервисом.'
      : 'Could not connect to the service.'
}
