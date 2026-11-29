import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: '/sessions/forgot-password/reset',
        destination: '/auth/forgot-password/reset',
        permanent: false,
      },
    ]
  },
  logging: {
    serverFunctions: false,
    incomingRequests: {
      ignore: [/^\/api\/auth\/callback\/(?:google|github)(?:[/?]|$)/],
    },
  },
  experimental: {
    turbopackFileSystemCacheForDev: false,
  },
}

export default nextConfig
