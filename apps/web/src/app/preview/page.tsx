import { Suspense } from 'react'
import Loading from '@/app/loading'
import { Catalog } from '@/components/catalog'
import { type Filters, localeOf } from '@/lib/events'
import { previewEvents } from '@/lib/preview'
export const metadata = {
  title: 'Дизайн-предпросмотр',
  robots: { index: false, follow: false },
}
async function PageContent({ searchParams }: { searchParams: Promise<Filters> }) {
  const filters = await searchParams
  return <Catalog events={previewEvents} filters={filters} lang={localeOf(filters.lang)} preview />
}

export default function Page(props: Parameters<typeof PageContent>[0]) {
  return (
    <Suspense fallback={<Loading />}>
      <PageContent {...props} />
    </Suspense>
  )
}
