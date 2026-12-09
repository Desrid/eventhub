import { test, expect } from '@playwright/test'
import { previewEvents } from '../../src/lib/preview'
const event = {
  ...previewEvents[0]!,
  version: 1,
  published: true,
  organizerEmail: 'organizer@eventhub.test',
}
const user = {
  id: 'test-user',
  name: 'Тест',
  email: 'participant@eventhub.test',
  role: 'participant',
}
const order = {
  id: 'a'.repeat(32),
  eventId: event.id,
  status: 'held',
  total: event.price,
  expiresAt: '2026-12-12T06:00:00Z',
  createdAt: '2026-11-16T10:00:00Z',
  checkoutUrl: null,
  event,
  attendees: [{ id: 'attendee', name: 'Тест', email: user.email, status: 'held' }],
}

test('catalog filters survive reload, reset and RU/EN navigation', async ({ page }) => {
  await page.goto('/preview')
  await expect(page.locator('.event-card')).toHaveCount(6)
  await expect(page.getByRole('button', { name: 'Найти', exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Фильтры', exact: true }).click()
  await page.getByRole('combobox', { name: 'Город', exact: true }).click()
  await page.getByRole('option', { name: 'Москва', exact: true }).click()
  await expect(page).toHaveURL(/city=/)
  await expect(page.locator('.event-card')).toHaveCount(2)
  const count = await page.locator('.event-card').count()
  await page.reload()
  await expect(page.locator('.event-card')).toHaveCount(count)
  await page.getByRole('link', { name: 'EN', exact: true }).click()
  await expect(page.getByRole('combobox', { name: 'City', exact: true })).toContainText('Moscow')
  if (!(await page.getByRole('button', { name: 'Reset', exact: true }).isVisible()))
    await page.getByRole('button', { name: 'Filters', exact: true }).click()
  await page.getByRole('button', { name: 'Reset', exact: true }).click()
  await expect(page.locator('.event-card')).toHaveCount(6)
  await page.getByRole('textbox', { name: 'Search events', exact: true }).fill('Frontend')
  await expect(page.locator('.event-card')).toHaveCount(1)
  await expect(page).toHaveURL(/q=Frontend/)
  await page.getByRole('textbox', { name: 'Search events', exact: true }).fill('')
  await expect(page.locator('.event-card')).toHaveCount(6)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})
test('account login and logout use generated contracts', async ({ page }) => {
  let signedIn = false
  await page.route('**/api/service/**', (route) => {
    const path = new URL(route.request().url()).pathname
    if (path.endsWith('/auth/login')) {
      signedIn = true
      return route.fulfill({ json: { user } })
    }
    if (path.endsWith('/auth/logout')) {
      signedIn = false
      return route.fulfill({ json: { ok: true } })
    }
    if (path.endsWith('/auth/me'))
      return route.fulfill({
        status: signedIn ? 200 : 401,
        json: signedIn ? { user } : { message: 'Войдите', code: 'unauthorized' },
      })
    return route.fulfill({ json: { items: [] } })
  })
  await page.goto('/account')
  await page.getByRole('textbox', { name: 'Email', exact: true }).fill(user.email)
  await page.getByLabel('Пароль', { exact: true }).fill('EventHub-test-2026')
  await page.getByRole('button', { name: 'Войти', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Привет, Тест' })).toBeVisible()
  await page.getByRole('button', { name: 'Выйти', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Войти', exact: true })).toBeVisible()
})
test('booking retries retain idempotency and cancellation requires confirmation', async ({
  page,
}) => {
  const keys: string[] = []
  let canceled = false
  await page.route('**/api/service/**', (route) => {
    const path = new URL(route.request().url()).pathname
    if (path.endsWith('/registrations')) {
      keys.push(route.request().headers()['idempotency-key']!)
      return route.fulfill({
        status: keys.length === 1 ? 503 : 201,
        json: keys.length === 1 ? { message: 'Попробуйте ещё раз', code: 'unavailable' } : order,
      })
    }
    if (path.endsWith('/cancel')) canceled = true
    return route.fulfill({ json: { ...order, status: canceled ? 'canceled' : 'held' } })
  })
  await page.goto(`/events/${event.slug}`)
  await page.locator('input[name="name-0"]').fill('Тестовый участник')
  await page.locator('input[name="email-0"]').fill(user.email)
  await page.getByRole('button', { name: 'Забронировать место', exact: true }).click()
  await expect(page.locator('.form-error')).toHaveText('Попробуйте ещё раз')
  await page.getByRole('button', { name: 'Забронировать место', exact: true }).click()
  await page.getByRole('link', { name: 'Открыть билет', exact: true }).click()
  expect(keys).toHaveLength(2)
  expect(keys[0]).toBe(keys[1])
  await page.getByRole('button', { name: 'Отменить запись', exact: true }).click()
  await page.getByRole('button', { name: 'Сохранить запись', exact: true }).click()
  expect(canceled).toBe(false)
  await page.getByRole('button', { name: 'Отменить запись', exact: true }).click()
  await page.getByRole('button', { name: 'Да, отменить', exact: true }).click()
  await expect(page.getByRole('status')).toHaveText('Отменено')
})
test('BFF rejects foreign origins and unknown routes', async ({ request }) => {
  expect(
    (
      await request.post('/api/service/auth/login', {
        headers: { Origin: 'https://foreign.test' },
        data: {},
      })
    ).status(),
  ).toBe(403)
  expect((await request.get('/api/service/unknown')).status()).toBe(404)
  expect((await request.get('/api/health')).status()).toBe(200)
  expect((await request.get('/api/ready')).status()).toBe(200)
})
