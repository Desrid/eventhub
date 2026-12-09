export function isAllowedRequestOrigin(
  origin: string | null,
  expectedOrigin: string,
  requestHost: string | null,
  development: boolean,
): boolean {
  if (!origin) return false
  if (origin === expectedOrigin) return true
  if (!development || !requestHost) return false
  try {
    const actual = new URL(origin)
    const expected = new URL(expectedOrigin)
    const loopback = new Set(['localhost', '127.0.0.1'])
    return (
      loopback.has(actual.hostname) &&
      loopback.has(expected.hostname) &&
      actual.origin === origin &&
      actual.protocol === expected.protocol &&
      actual.port === expected.port &&
      actual.host === requestHost
    )
  } catch {
    return false
  }
}
