import { test } from 'vitest'
import assert from 'node:assert/strict'
import { filterEvents, eventTime, money } from '../src/lib/events'
import type { Event } from '../src/lib/events'
test('date filters use the local event day across UTC midnight', () => {
  const event = {
    id: 'timezone-test',
    startsAt: '2026-12-10T22:30:00Z',
    timezone: 'Europe/Moscow',
    available: 1,
    title: { ru: 'Тест', en: 'Test' },
    description: { ru: 'Тест', en: 'Test' },
    city: 'Москва',
    cityEn: 'Moscow',
  } as Event
  assert.equal(filterEvents([event], { from: '2026-12-11', to: '2026-12-11' }).length, 1)
  assert.equal(filterEvents([event], { to: '2026-12-10' }).length, 0)
})
test('Vladivostok time is independent of the server time zone', () => {
  assert.match(
    eventTime({ startsAt: '2026-12-18T08:00:00Z', timezone: 'Asia/Vladivostok' } as Event, 'en'),
    /18:00 GMT\+10/,
  )
})
test('displayed prices preserve kopecks', () => {
  assert.match(money(149950, 'ru'), /499,50/)
  assert.match(money(150000, 'ru'), /500/)
})
