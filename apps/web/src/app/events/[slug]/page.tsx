import { Suspense } from 'react'
import Loading from '@/app/loading'
import { loadEvents } from '@/lib/events.server'
import { notFound } from 'next/navigation'
import { localeOf, type Filters } from '@/lib/events'
import { EventDetail } from '@/components/event-detail'
type Props = {
  params: Promise<{ slug: string }>
  searchParams: Promise<Filters>
}
export async function generateMetadata({ params, searchParams }: Props) {
  const { slug } = await params,
    lang = localeOf((await searchParams).lang),
    { events } = await loadEvents(),
    e = events.find((e) => e.slug === slug)
  return e
    ? {
        title: e.title[lang],
        description: e.description[lang],
        openGraph: {
          title: e.title[lang],
          description: e.description[lang],
          type: 'website' as const,
        },
        alternates: { canonical: `/events/${slug}?lang=${lang}` },
      }
    : { title: 'Событие не найдено' }
}
async function PageContent({ params, searchParams }: Props) {
  const { slug } = await params,
    lang = localeOf((await searchParams).lang),
    { events } = await loadEvents(),
    event = events.find((e) => e.slug === slug)
  if (!event) notFound()
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: event.title[lang],
    description: event.description[lang],
    startDate: event.startsAt,
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    eventStatus: 'https://schema.org/EventScheduled',
    location: {
      '@type': 'Place',
      name: event.venue[lang],
      address: event.address[lang],
    },
    offers: {
      '@type': 'Offer',
      price: event.price / 100,
      priceCurrency: 'RUB',
      availability:
        event.available > 0 ? 'https://schema.org/InStock' : 'https://schema.org/SoldOut',
      url: `${process.env.PUBLIC_WEB_URL || 'http://localhost:3000'}/events/${event.slug}`,
    },
  }
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema).replace(/</g, '\\u003c'),
        }}
      />
      <EventDetail event={event} lang={lang} />
    </>
  )
}

export default function Page(props: Parameters<typeof PageContent>[0]) {
  return (
    <Suspense fallback={<Loading />}>
      <PageContent {...props} />
    </Suspense>
  )
}
