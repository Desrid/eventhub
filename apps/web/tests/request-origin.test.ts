import { describe, expect, it } from 'vitest'
import { isAllowedRequestOrigin } from '../src/lib/request-origin'

const canonical = 'http://127.0.0.1:3000'

describe('same-origin request validation', () => {
  it('accepts the configured origin', () => {
    expect(isAllowedRequestOrigin(canonical, canonical, '127.0.0.1:3000', false)).toBe(true)
  })

  it('accepts the same-site localhost alias only in development', () => {
    expect(isAllowedRequestOrigin('http://localhost:3000', canonical, 'localhost:3000', true)).toBe(
      true,
    )
    expect(
      isAllowedRequestOrigin('http://localhost:3000', canonical, 'localhost:3000', false),
    ).toBe(false)
  })

  it.each([
    [null, 'localhost:3000'],
    ['null', 'localhost:3000'],
    ['http://evil.test:3000', 'localhost:3000'],
    ['http://localhost:3100', 'localhost:3100'],
    ['https://localhost:3000', 'localhost:3000'],
    ['http://localhost:3000', '127.0.0.1:3000'],
    ['http://localhost:3000/path', 'localhost:3000'],
  ])('rejects origin %s with host %s', (origin, host) => {
    expect(isAllowedRequestOrigin(origin, canonical, host, true)).toBe(false)
  })
})
