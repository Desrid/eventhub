import { readFileSync, writeFileSync } from 'node:fs'
import { parse, stringify } from 'yaml'
// Generate the browser BFF contract from the canonical backend contract.
// Internal/webhook routes stay server-side; bearer tokens never enter browser DTOs.
const contract = parse(
  readFileSync(new URL('../../../../../contracts/openapi.yaml', import.meta.url), 'utf8'),
)
const names: Record<string, string> = {
  'get /api/v1/events': 'getEvents',
  'post /api/v1/auth/login': 'login',
  'post /api/v1/auth/register': 'register',
  'get /api/v1/auth/me': 'getSession',
  'post /api/v1/auth/logout': 'logout',
  'post /api/v1/registrations': 'createRegistration',
  'get /api/v1/orders': 'getOrders',
  'get /api/v1/orders/{id}': 'getOrder',
  'post /api/v1/orders/{id}/cancel': 'cancelOrder',
  'get /api/v1/organizer/events': 'getManagedEvents',
  'get /api/v1/organizer/events/{eventId}/attendees': 'getAttendees',
}
const paths: Record<string, unknown> = {}
for (const [path, definition] of Object.entries(contract.paths) as [
  string,
  Record<string, unknown>,
][]) {
  if (!path.startsWith('/api/v1/') || path.endsWith('.csv') || path.includes('/staff/')) continue
  for (const method of ['get', 'post']) {
    const operation = definition[method] as Record<string, unknown> | undefined
    if (operation) {
      operation.operationId = names[`${method} ${path}`]
      operation.summary ||= names[`${method} ${path}`]
    }
  }
  // Public catalog has no BFF dependency; server SDK overrides the base URL.
  paths[path === '/api/v1/events' ? path : path.replace('/api/v1/', '/api/service/')] = definition
}
contract.paths = paths
contract.servers = [{ url: '/' }]
contract.security = []
contract.components.responses.Session.content['application/json'].schema = {
  type: 'object',
  required: ['user'],
  properties: { user: { $ref: '#/components/schemas/User' } },
}
writeFileSync(new URL('../bundled.yaml', import.meta.url), stringify(contract))
