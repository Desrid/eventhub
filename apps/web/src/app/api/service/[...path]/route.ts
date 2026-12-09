import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { isIP } from 'node:net'
import { isAllowedRequestOrigin } from '@/lib/request-origin'
const allowed =
  /^(auth\/(login|register|logout|me)|registrations|orders(?:\/[a-f0-9]{32}(?:\/cancel)?)?|organizer\/events(?:\/[a-zA-Z0-9_-]+\/attendees(?:\.csv)?)?|staff\/operations)$/
async function forward(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const path = (await params).path.join('/')
  if (!allowed.test(path)) return NextResponse.json({ code: 'not_found' }, { status: 404 })
  if (request.method !== 'GET') {
    const origin = request.headers.get('origin')
    const expectedOrigin =
      process.env.PUBLIC_WEB_URL || `${request.nextUrl.protocol}//${request.headers.get('host')}`
    if (
      !isAllowedRequestOrigin(
        origin,
        expectedOrigin,
        request.headers.get('host'),
        process.env.NODE_ENV === 'development',
      )
    )
      return NextResponse.json(
        {
          code: 'invalid_origin',
          message: 'Обновите страницу и повторите запрос.',
        },
        { status: 403 },
      )
  }
  if (Number(request.headers.get('content-length') || 0) > 65536)
    return NextResponse.json({ code: 'body_too_large' }, { status: 413 })
  const jar = await cookies(),
    token = jar.get('eventhub-session')?.value,
    headers = new Headers({ 'Content-Type': 'application/json' })
  headers.set('Accept-Language', jar.get('eventhub-lang')?.value === 'en' ? 'en' : 'ru')
  if (token) headers.set('Authorization', `Bearer ${token}`)
  const key = request.headers.get('Idempotency-Key')
  if (key) headers.set('Idempotency-Key', key)
  if (process.env.BFF_SECRET) {
    headers.set('X-BFF-Secret', process.env.BFF_SECRET)
    const clientIp = request.headers.get('X-EventHub-Client-IP')
    if (process.env.TRUST_PROXY === '1' && clientIp && isIP(clientIp))
      headers.set('X-Client-IP', clientIp)
  }
  try {
    const response = await fetch(
      `${process.env.API_INTERNAL_URL || 'http://127.0.0.1:8000'}/api/v1/${path}${request.nextUrl.search}`,
      {
        method: request.method,
        headers,
        body: request.method === 'GET' ? undefined : await request.text(),
        cache: 'no-store',
        signal: AbortSignal.timeout(12000),
      },
    )
    if (path.endsWith('.csv'))
      return new NextResponse(response.body, {
        status: response.status,
        headers: {
          'Content-Type': response.headers.get('Content-Type') || 'text/csv',
          'Content-Disposition':
            response.headers.get('Content-Disposition') || 'attachment; filename=attendees.csv',
          'Cache-Control': 'no-store',
        },
      })
    const data = await response.json()
    if (response.ok && data.token) {
      jar.set('eventhub-session', data.token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: (process.env.PUBLIC_WEB_URL || request.nextUrl.origin).startsWith('https:'),
        path: '/',
        maxAge: 604800,
      })
      delete data.token
    }
    if (response.ok && path === 'auth/logout') jar.delete('eventhub-session')
    return NextResponse.json(data, {
      status: response.status,
      headers: { 'Cache-Control': 'no-store' },
    })
  } catch {
    return NextResponse.json(
      {
        code: 'service_unavailable',
        message: 'Не удалось связаться с сервисом. Попробуйте ещё раз.',
      },
      { status: 503 },
    )
  }
}
export const GET = forward
export const POST = forward
