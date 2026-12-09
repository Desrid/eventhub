import type { StorybookConfig } from '@storybook/nextjs-vite'
const config: StorybookConfig = {
  stories: ['../packages/core/**/*.stories.tsx', '../src/**/*.stories.tsx'],
  addons: ['@storybook/addon-a11y', '@storybook/addon-docs'],
  framework: '@storybook/nextjs-vite',
  typescript: { reactDocgen: false },
}
export default config
