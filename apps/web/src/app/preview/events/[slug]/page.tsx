import { Suspense } from 'react'
import Loading from '@/app/loading'
import { notFound } from 'next/navigation'
import { localeOf, type Filters } from '@/lib/events'
import { previewEvents } from '@/lib/preview'
import { EventDetail } from '@/components/event-detail'
export const metadata = {
  title: 'Событие · Предпросмотр',
  robots: { index: false, follow: false },
}
async function PageContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<Filters>
}) {
  const { slug } = await params
  const event = previewEvents.find((e) => e.slug === slug)
  if (!event) notFound()
  return <EventDetail event={event} lang={localeOf((await searchParams).lang)} preview />
}

export default function Page(props: Parameters<typeof PageContent>[0]) {
  return (
    <Suspense fallback={<Loading />}>
      <PageContent {...props} />
    </Suspense>
  )
}
