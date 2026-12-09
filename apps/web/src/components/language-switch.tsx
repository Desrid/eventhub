'use client'

import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import type { Locale } from '@/lib/events'
import type { Route } from 'next'
export function LanguageSwitch({ lang }: { lang: Locale }) {
  const path = usePathname(),
    params = new URLSearchParams(useSearchParams().toString())
  const next = lang === 'ru' ? 'en' : 'ru'
  params.set('lang', next)
  return (
    <Link className="language" href={`${path}?${params}` as Route} lang={next}>
      {next.toUpperCase()}
    </Link>
  )
}
