import { serverEnvironment } from '@/env/server'
import { connection } from 'next/server'
export async function GET() {
  await connection()
  try {
    const response = await fetch(`${serverEnvironment.API_INTERNAL_URL}/health/ready`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(3000),
    })
    return Response.json(
      { status: response.ok ? 'ready' : 'unavailable' },
      { status: response.ok ? 200 : 503, headers: { 'Cache-Control': 'no-store' } },
    )
  } catch {
    return Response.json(
      { status: 'unavailable' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    )
  }
}
