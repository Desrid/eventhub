import 'server-only'
import { getEvents } from '@repo/api'
import { serverEnvironment } from '@/env/server'
import { logger } from '@/observability/logger'
import type { Event } from './events'
import { connection } from 'next/server'
import { cache } from 'react'
export const loadEvents = cache(async (): Promise<{ events: Event[]; error: boolean }> => {
  await connection()
  try {
    const result = await getEvents({
      baseUrl: serverEnvironment.API_INTERNAL_URL,
      cache: 'no-store',
      signal: AbortSignal.timeout(4000),
    })
    return { events: result.data.items, error: false }
  } catch {
    logger.warn('Catalog API unavailable or returned an invalid contract')
    return { events: [], error: true }
  }
})
