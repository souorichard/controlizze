import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createJob } from '../../jobs/create-job.ts'

const { schedule, jobEnv, task } = vi.hoisted(() => {
  const task = { stop: vi.fn(), destroy: vi.fn() }
  return {
    schedule:
      vi.fn<
        (
          expression: string,
          run: () => Promise<void>,
          options: object,
        ) => typeof task
      >(),
    jobEnv: { NODE_ENV: 'test' },
    task,
  }
})

vi.mock('node-cron', () => ({ default: { schedule } }))
vi.mock('../../env.ts', () => ({ env: jobEnv }))

const expressions = {
  production: '0 0 * * *',
  development: '*/5 * * * *',
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-07-15T15:00:00.000Z'))
  vi.spyOn(console, 'log').mockImplementation(() => undefined)
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
  schedule.mockReset()
  schedule.mockReturnValue(task)
  task.stop.mockReset()
  task.destroy.mockReset()
  jobEnv.NODE_ENV = 'test'
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

it.each([
  ['production', expressions.production],
  ['development', expressions.development],
  ['test', expressions.development],
])('runs immediately and retains the %s schedule in São Paulo', async (environment, expression) => {
  jobEnv.NODE_ENV = environment
  const fn = vi.fn(async () => undefined)

  const job = createJob({ name: 'TestJob', fn, schedule: expressions })

  expect(fn).toHaveBeenCalledTimes(1)
  expect(job.task).toBe(task)
  expect(schedule).toHaveBeenCalledExactlyOnceWith(
    expression,
    expect.any(Function),
    { name: 'TestJob', timezone: 'America/Sao_Paulo' },
  )
  await job.stop()
})

it('prevents a new run during shutdown and waits for the immediate run before destroying the task', async () => {
  const inFlight = Promise.withResolvers<void>()
  const fn = vi.fn(() => inFlight.promise)
  const job = createJob({ name: 'TestJob', fn, schedule: expressions })
  const [, run] = schedule.mock.calls[0]
  const stopping = job.stop()

  try {
    expect(job.stop()).toBe(stopping)
    expect(task.stop).toHaveBeenCalledTimes(1)
    await run()
    expect(fn).toHaveBeenCalledTimes(1)
    expect(task.destroy).not.toHaveBeenCalled()
  } finally {
    inFlight.resolve()
    await stopping
  }

  expect(task.destroy).toHaveBeenCalledTimes(1)
  await run()
  expect(fn).toHaveBeenCalledTimes(1)
})

it('skips a scheduled invocation while another scheduled run is active', async () => {
  const activeRun = Promise.withResolvers<void>()
  const fn = vi.fn<() => Promise<void>>().mockResolvedValue(undefined)
  const job = createJob({ name: 'TestJob', fn, schedule: expressions })
  const [, run] = schedule.mock.calls[0]
  await Promise.resolve()
  await Promise.resolve()

  fn.mockReturnValueOnce(activeRun.promise)
  const firstTick = run()
  try {
    await run()
    expect(fn).toHaveBeenCalledTimes(2)
  } finally {
    activeRun.resolve()
    await firstTick
  }

  await run()
  expect(fn).toHaveBeenCalledTimes(3)
  await job.stop()
})

it('logs a failed run and allows the next scheduled invocation', async () => {
  const error = new Error('Job failed')
  const fn = vi.fn<() => Promise<void>>().mockRejectedValueOnce(error)
  fn.mockResolvedValue(undefined)
  const job = createJob({ name: 'TestJob', fn, schedule: expressions })
  const [, run] = schedule.mock.calls[0]
  await Promise.resolve()
  await Promise.resolve()

  expect(console.error).toHaveBeenCalledWith('[TestJob] Error:', error)
  await run()
  expect(fn).toHaveBeenCalledTimes(2)
  await job.stop()
})

it('finishes the active run and destroys the task even when stopping the cron task fails', async () => {
  const error = new Error('Task cannot stop')
  const inFlight = Promise.withResolvers<void>()
  task.stop.mockRejectedValueOnce(error)
  const job = createJob({
    name: 'TestJob',
    fn: () => inFlight.promise,
    schedule: expressions,
  })

  const stopping = job.stop()
  const result = expect(stopping).rejects.toThrow(error)
  await Promise.resolve()
  expect(task.destroy).not.toHaveBeenCalled()
  inFlight.resolve()

  await result
  expect(task.destroy).toHaveBeenCalledTimes(1)
})
