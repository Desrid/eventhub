import { cpSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const root = new URL('../', import.meta.url)
const path = (relative) => fileURLToPath(new URL(relative, root))
if (!existsSync(path('.next/standalone/server.js'))) throw new Error('Run npm run build first')
cpSync(path('.next/static'), path('.next/standalone/.next/static'), { recursive: true })
if (existsSync(path('public')))
  cpSync(path('public'), path('.next/standalone/public'), { recursive: true })
console.log('Standalone assets are ready')
