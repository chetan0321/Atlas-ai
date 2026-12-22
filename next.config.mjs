/** @type {import('next').NextConfig} */
const nextConfig = {
  reactCompiler: true,

  // Allow LAN dev access (e.g. http://192.168.0.103:3000) without blocking /_next dev resources
  allowedDevOrigins: ['192.168.0.103'],

  // Turbopack config
  turbopack: {
    root: import.meta.dirname,
  },

  // Enable gzip/brotli compression
  compress: true,

  // Optimise images
  images: {
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 3600,
  },

  // Add performance-focused HTTP headers on every route
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options',        value: 'DENY' },
          // Hint browser to prefetch DNS for external deps
          { key: 'Link', value: '<https://fonts.googleapis.com>; rel=preconnect' },
        ],
      },
    ]
  },

  // Experimental: enable package import optimisation to reduce bundle size
  experimental: {
    optimizePackageImports: ['lucide-react'],
  },
}

export default nextConfig
