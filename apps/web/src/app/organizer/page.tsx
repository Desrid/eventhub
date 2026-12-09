import { Suspense } from 'react'
import Loading from '@/app/loading'
import { Header, Footer } from '@/components/ui'
import { Organizer } from '@/components/organizer'
import { localeOf } from '@/lib/events'
export const metadata = {
  title: 'Кабинет организатора',
  robots: { index: false, follow: false },
}
async function PageContent({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  const lang = localeOf((await searchParams).lang)
  return (
    <>
      <Header lang={lang} />
      <main id="main" className="container organizer-page">
        <Organizer lang={lang} />
      </main>
      <Footer lang={lang} />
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
