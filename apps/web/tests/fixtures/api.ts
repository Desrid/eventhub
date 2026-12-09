import { createServer } from 'node:http'
import { previewEvents } from '../../src/lib/preview'
export const events = previewEvents.map((event) => ({
  ...event,
  version: 1,
  published: true,
  organizerEmail: 'organizer@eventhub.test',
}))
const server = createServer((request, response) => {
  response.setHeader('Content-Type', 'application/json')
  const path = new URL(request.url || '/', 'http://127.0.0.1').pathname
  if (path === '/api/v1/events') response.end(JSON.stringify({ items: events }))
  else if (path === '/health/ready') response.end(JSON.stringify({ status: 'ready' }))
  else {
    response.statusCode = 401
    response.end(
      JSON.stringify({ code: 'unauthorized', message: 'Войдите в аккаунт.', requestId: 'fixture' }),
    )
  }
})
server.listen(18000, '127.0.0.1', () => console.log('Read-only E2E fixture API on 18000'))
