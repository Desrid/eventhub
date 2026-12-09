import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
export function proxy(request: NextRequest) {
  const response = NextResponse.next()
  const lang = request.nextUrl.searchParams.get('lang')
  if (lang === 'ru' || lang === 'en')
    response.cookies.set('eventhub-lang', lang, { sameSite: 'lax', path: '/' })
  return response
}
export const config = { matcher: ['/((?!_next|favicon.ico|api).*)'] }
