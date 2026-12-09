import { Suspense } from 'react'
import Loading from '@/app/loading'
import { Header, Footer } from '@/components/ui'
import { Account } from '@/components/account'
import { localeOf } from '@/lib/events'
export const metadata = {
  title: 'Мои билеты',
  robots: { index: false, follow: false },
}
async function PageContent({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string; next?: string }>
}) {
  const params = await searchParams
  const lang = localeOf(params.lang)
  return (
    <>
      <Header lang={lang} />
      <main id="main" className="container">
        <Account lang={lang} next={params.next} />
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
