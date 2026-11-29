import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { registerJobs } from '../../jobs/index.ts'

const { listen, close, end, stop, createJob } = vi.hoisted(() => {
  const stop = vi.fn<() => Promise<void>>()
  return {
    listen: vi.fn<() => Promise<void>>(),
    close: vi.fn<() => Promise<void>>(),
    end: vi.fn<() => Promise<void>>(),
    stop,
    createJob: vi.fn(() => ({ task: {}, stop })),
  }
})

vi.mock('../../env.ts', () => ({
  env: { NODE_ENV: 'production', SERVER_PORT: 3333 },
}))
vi.mock('../../http/app.ts', () => ({
  buildApp: () => ({ listen, close }),
}))
vi.mock('../../db/index.ts', () => ({
  db: { $client: { end } },
}))
vi.mock('../../jobs/create-job.ts', () => ({ createJob }))

let previousExitCode: typeof process.exitCode
let previousListeners: ReturnType<typeof process.listeners>
let previousInterruptListeners: ReturnType<typeof process.listeners>

function shutdownListener() {
  return process
    .listeners('SIGTERM')
    .find((listener) => !previousListeners.includes(listener))
}

function deferListen() {
  const called = Promise.withResolvers<void>()
  const listening = Promise.withResolvers<void>()
  listen.mockImplementationOnce(() => {
    called.resolve()
    return listening.promise
  })

  return { called: called.promise, ready: listening.resolve }
}

beforeEach(() => {
  vi.resetModules()
  vi.clearAllMocks()
  listen.mockResolvedValue(undefined)
  close.mockResolvedValue(undefined)
  end.mockResolvedValue(undefined)
  stop.mockResolvedValue(undefined)
  previousExitCode = process.exitCode
  previousListeners = process.listeners('SIGTERM')
  previousInterruptListeners = process.listeners('SIGINT')
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
})

afterEach(async () => {
  try {
    await shutdownListener()?.('SIGTERM')
  } finally {
    process.exitCode = previousExitCode
    vi.restoreAllMocks()
  }
})

it('registers every job and retains the handles with the expected cadences', () => {
  const jobs = registerJobs()

  expect(jobs).toEqual(createJob.mock.results.map((result) => result.value))
  expect(createJob.mock.calls).toEqual(
    [
      ['RecurrencesJob', '*/5 * * * *', '*/5 * * * *'],
      ['ExpireInvitesJob', '0 0 * * *', '*/5 * * * *'],
      ['CleanExpiredTokensJob', '0 0 * * *', '*/5 * * * *'],
      ['CleanExpiredOAuthAttemptsJob', '*/10 * * * *', '*/10 * * * *'],
    ].map(([name, production, development]) => [
      expect.objectContaining({ name, schedule: { production, development } }),
    ]),
  )
})

it('continues registering other jobs after a scheduling failure', () => {
  const error = new Error('Schedule failed')
  createJob.mockImplementationOnce(() => {
    throw error
  })

  expect(registerJobs()).toHaveLength(3)
  expect(createJob).toHaveBeenCalledTimes(4)
  expect(console.error).toHaveBeenCalledWith(
    '[Jobs] Failed to register startRecurrencesJob:',
    error,
  )
})

it('starts jobs only after the HTTP listener is ready', async () => {
  const listening = deferListen()
  const startup = import('../../http/server.ts')

  try {
    await listening.called
    expect(listen).toHaveBeenCalledExactlyOnceWith({
      host: '0.0.0.0',
      port: 3333,
    })
    expect(createJob).not.toHaveBeenCalled()
  } finally {
    listening.ready()
    await startup
  }

  expect(createJob).toHaveBeenCalledTimes(4)
})

it('closes startup resources without registering jobs when listen fails', async () => {
  const error = new Error('HTTP listen failed')
  listen.mockRejectedValueOnce(error)

  await import('../../http/server.ts')

  expect(createJob).not.toHaveBeenCalled()
  expect(close).toHaveBeenCalledTimes(1)
  expect(end).toHaveBeenCalledTimes(1)
  expect(console.error).toHaveBeenCalledWith(
    '[Startup] Failed to start the HTTP server:',
    error,
  )
  expect(process.exitCode).toBe(1)
  expect(shutdownListener()).toBeUndefined()
})

it('stops jobs once and waits for their work and HTTP requests before closing PostgreSQL', async () => {
  const inFlightJob = Promise.withResolvers<void>()
  const inFlightHttp = Promise.withResolvers<void>()
  stop.mockReturnValue(inFlightJob.promise)
  close.mockReturnValue(inFlightHttp.promise)
  await import('../../http/server.ts')

  const shutdown = shutdownListener()
  if (!shutdown) throw new Error('Shutdown handler was not registered')
  const stopping = shutdown('SIGTERM')

  try {
    const interrupt = process
      .listeners('SIGINT')
      .find((listener) => !previousInterruptListeners.includes(listener))
    expect(stopping).toBeInstanceOf(Promise)
    expect(interrupt?.('SIGINT')).toBe(stopping)
    expect(stop).toHaveBeenCalledTimes(4)
    expect(close).toHaveBeenCalledTimes(1)
    expect(end).not.toHaveBeenCalled()

    inFlightJob.resolve()
    await Promise.resolve()
    expect(end).not.toHaveBeenCalled()
  } finally {
    inFlightJob.resolve()
    inFlightHttp.resolve()
    await stopping
  }

  expect(end).toHaveBeenCalledTimes(1)
  expect(shutdownListener()).toBeUndefined()
})

it('finishes shutdown if a job cannot stop cleanly', async () => {
  const error = new Error('Job shutdown failed')
  stop.mockRejectedValueOnce(error)
  await import('../../http/server.ts')

  const shutdown = shutdownListener()
  if (!shutdown) throw new Error('Shutdown handler was not registered')
  await shutdown('SIGTERM')

  expect(stop).toHaveBeenCalledTimes(4)
  expect(close).toHaveBeenCalledTimes(1)
  expect(end).toHaveBeenCalledTimes(1)
  expect(process.exitCode).toBe(1)
  expect(console.error).toHaveBeenCalledWith(
    '[Shutdown] Failed to close a resource:',
    error,
  )
})

it('does not register jobs when shutdown starts while listen is pending', async () => {
  const listening = deferListen()
  const startup = import('../../http/server.ts')

  try {
    await listening.called
    const shutdown = shutdownListener()
    if (!shutdown) throw new Error('Shutdown handler was not registered')
    await shutdown('SIGTERM')
  } finally {
    listening.ready()
    await startup
  }

  expect(createJob).not.toHaveBeenCalled()
  expect(close).toHaveBeenCalledTimes(1)
  expect(end).toHaveBeenCalledTimes(1)
})
