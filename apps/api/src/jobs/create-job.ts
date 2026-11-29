import cron from 'node-cron'
import { env } from '../env.ts'

interface CreateJobOptions {
  name: string
  fn: () => Promise<void>
  schedule: {
    production: string
    development: string
  }
}

export function createJob({ name, fn, schedule }: CreateJobOptions) {
  let running: Promise<void> | undefined
  let stopping = false
  let shutdown: Promise<void> | undefined

  async function execute() {
    const startedAt = Date.now()

    try {
      await fn()

      if (env.NODE_ENV !== 'production') {
        console.log(`[${name}] Done in ${Date.now() - startedAt}ms`)
      }
    } catch (error) {
      console.error(`[${name}] Error:`, error)
    }
  }

  async function run() {
    if (stopping || running) return

    running = execute()
    try {
      await running
    } finally {
      running = undefined
    }
  }

  const task = cron.schedule(
    env.NODE_ENV === 'production' ? schedule.production : schedule.development,
    run,
    { name, timezone: 'America/Sao_Paulo' },
  )
  if (env.NODE_ENV !== 'production') {
    console.log(`[${name}] Started!`)
  }
  void run()

  return {
    task,
    stop() {
      stopping = true
      shutdown ??= (async () => {
        try {
          await task.stop()
        } finally {
          try {
            await running
          } finally {
            await task.destroy()
          }
        }
      })()
      return shutdown
    },
  }
}
