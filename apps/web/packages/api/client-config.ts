import type { Config } from './client'
// The package has no dependency on application env or session cookies.
// Browser calls go through the allowlisted, same-origin BFF. Servers pass an explicit baseUrl.
export function createClientConfig(override: Config): Config {
  return { baseUrl: '', credentials: 'same-origin', ...override }
}
