import 'server-only'
import { createEnv } from '@t3-oss/env-nextjs'
import { z } from 'zod'
export const serverEnvironment = createEnv({
  server: {
    API_INTERNAL_URL: z.url().default('http://127.0.0.1:8000'),
    PUBLIC_WEB_URL: z.url().default('http://localhost:3000'),
    BFF_SECRET: z.string().optional(),
  },
  experimental__runtimeEnv: {},
  emptyStringAsUndefined: true,
})
