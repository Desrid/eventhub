import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
const root = new URL('../codegen/', import.meta.url)
function snapshot(path: string): string {
  return readdirSync(path, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((entry) => {
      const full = join(path, entry.name)
      return entry.isDirectory()
        ? snapshot(full)
        : `${entry.name}:${createHash('sha256').update(readFileSync(full)).digest('hex')}`
    })
    .join('\n')
}
const path = (await import('node:url')).fileURLToPath(root)
const before = snapshot(path)
execFileSync(process.execPath, [process.env.npm_execpath!, 'run', 'gen'], {
  cwd: new URL('../', import.meta.url),
  stdio: 'inherit',
})
if (before !== snapshot(path))
  throw new Error(
    'API codegen drift: regenerate and commit the contract and generated files together',
  )
console.log('API codegen is reproducible')
