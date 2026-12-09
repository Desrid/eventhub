import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { playwright } from '@vitest/browser-playwright'
import { fileURLToPath } from 'node:url'
const alias = {
  '@': fileURLToPath(new URL('./src', import.meta.url)),
  '#': fileURLToPath(new URL('./src', import.meta.url)),
}
export default defineConfig({
  test: {
    projects: [
      {
        resolve: { alias },
        test: {
          name: 'unit',
          environment: 'node',
          include: ['tests/**/*.test.ts', 'packages/**/*.unit.test.ts'],
          exclude: ['**/node_modules/**'],
        },
      },
      {
        plugins: [react()],
        optimizeDeps: {
          include: [
            '@base-ui/react/button',
            '@base-ui/react/checkbox',
            '@base-ui/react/select',
            '@base-ui/react/dialog',
            '@base-ui/react/popover',
            '@tanstack/react-form',
            'class-variance-authority',
            'clsx',
            'tailwind-merge',
          ],
        },
        resolve: { alias },
        test: {
          name: 'component',
          setupFiles: ['./tests/setup-browser.ts'],
          include: ['packages/core/**/*.component.test.tsx'],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: 'chromium' }],
          },
        },
      },
    ],
  },
})
