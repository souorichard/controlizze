import { db } from '../db/index.ts'
import { env } from '../env.ts'
import { registerJobs } from '../jobs/index.ts'
import { buildApp } from './app.ts'

const app = buildApp()
let jobs: ReturnType<typeof registerJobs> = []
let closing: Promise<void> | undefined

async function closeResources() {
  const results = await Promise.allSettled([
    ...jobs.map((job) => job.stop()),
    app.close(),
  ])

  for (const result of results) {
    if (result.status === 'rejected') {
      console.error('[Shutdown] Failed to close a resource:', result.reason)
      process.exitCode = 1
    }
  }

  await db.$client.end()
}

function shutdown() {
  closing ??= closeResources()
    .catch((error) => {
      console.error('[Shutdown] Failed to close PostgreSQL:', error)
      process.exitCode = 1
    })
    .finally(() => {
      process.off('SIGINT', shutdown)
      process.off('SIGTERM', shutdown)
    })

  return closing
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)

try {
  await app.listen({ host: '0.0.0.0', port: env.SERVER_PORT })

  if (!closing) {
    jobs = registerJobs()

    if (env.NODE_ENV !== 'production') {
      console.log(`🔥 HTTP server running on ${env.API_URL}`)
      console.log(`📖 Docs available at ${env.API_URL}/docs`)
    }
  }
} catch (error) {
  if (!closing) {
    console.error('[Startup] Failed to start the HTTP server:', error)
    process.exitCode = 1
    await shutdown()
  }
}
