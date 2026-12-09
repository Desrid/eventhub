import { registry } from '@/observability/metrics'
import { connection } from 'next/server'
export async function GET() {
  await connection()
  return new Response(await registry.metrics(), {
    headers: { 'Content-Type': registry.contentType, 'Cache-Control': 'no-store' },
  })
}
