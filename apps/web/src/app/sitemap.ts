import { loadEvents } from '@/lib/events.server'
import type { MetadataRoute } from 'next'
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { events } = await loadEvents(),
    base = process.env.PUBLIC_WEB_URL || 'http://localhost:3000'
  return [
    { url: base, changeFrequency: 'daily', priority: 1 },
    ...events.map((e) => ({
      url: `${base}/events/${e.slug}`,
      changeFrequency: 'daily' as const,
      priority: 0.8,
    })),
  ]
}
