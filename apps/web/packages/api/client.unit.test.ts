import { test, expect } from 'vitest'
import { createClient, ApiError } from './client'
import { normalizeWireDates } from './wire-dates'
import { orderSchema } from './codegen/schemas/orderSchema'
test('legacy PostgreSQL wire dates become canonical UTC without changing timezone', () => {
  expect(
    normalizeWireDates({
      expiresAt: '2026-11-16 13:00:00.123456+03',
      event: { startsAt: '2026-12-12T10:00:00+03:00', timezone: 'Europe/Moscow' },
      name: '2026-11-16',
    }),
  ).toEqual({
    expiresAt: '2026-11-16T10:00:00.123Z',
    event: { startsAt: '2026-12-12T07:00:00.000Z', timezone: 'Europe/Moscow' },
    name: '2026-11-16',
  })
})
test('HTTP failures retain status for session handling', async () => {
  const client = createClient({
    fetch: async () => Response.json({ message: 'Войдите', code: 'unauthorized' }, { status: 401 }),
  })
  await expect(client.get({ url: '/test', throwOnError: true })).rejects.toMatchObject({
    name: 'ApiError',
    status: 401,
    message: 'Войдите',
  })
  expect(new ApiError(503, {})).toBeInstanceOf(Error)
})
test('SDK rejects an invalid successful response instead of passing it to the UI', async () => {
  const client = createClient({ fetch: async () => Response.json({ id: 'incomplete-order' }) })
  await expect(
    client.get({ url: '/test', throwOnError: true, validator: { response: orderSchema } }),
  ).rejects.toMatchObject({ name: 'ZodError' })
})
