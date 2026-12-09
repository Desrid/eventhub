// PostgreSQL currently sends order timestamps with a space and a short UTC offset.
// Normalize only known timestamp fields before Zod checks the canonical DTO.
// Event timezone remains a separate IANA field; display is still in the event's zone.
const dateFields = new Set(['createdAt', 'expiresAt', 'startsAt', 'registrationOpensAt'])
const timestamp = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}(?::?\d{2})?)$/
export function normalizeWireDates(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(normalizeWireDates)
  if (!value || typeof value !== 'object') return value
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => {
      if (dateFields.has(key) && typeof item === 'string' && timestamp.test(item)) {
        const date = new Date(item.replace(' ', 'T').replace(/([+-]\d{2})$/, '$1:00'))
        return [key, Number.isFinite(date.getTime()) ? date.toISOString() : item]
      }
      return [key, normalizeWireDates(item)]
    }),
  )
}
