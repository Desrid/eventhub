import type { NextConfig } from 'next'
const config: NextConfig = {
  output: 'standalone',
  cacheComponents: true,
  partialPrefetching: false,
  reactCompiler: process.env.NODE_ENV === 'production',
  typedRoutes: true,
  reactStrictMode: true,
  transpilePackages: ['@repo/core', '@repo/api'],
  experimental: { optimizePackageImports: ['lucide-react', '@repo/core'] },
  poweredByHeader: false,
  distDir:
    process.env.EVENTHUB_DIST_DIR ||
    (process.env.NODE_ENV === 'development' ? '.next-dev' : '.next'),
}
export default config
