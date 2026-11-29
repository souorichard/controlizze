import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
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
