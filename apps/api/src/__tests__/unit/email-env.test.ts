import { afterEach, beforeEach, expect, it, vi } from 'vitest'

beforeEach(() => {
  vi.resetModules()
})

afterEach(() => {
  vi.unstubAllEnvs()
})

it('requires an explicit sender in production', async () => {
  vi.stubEnv('NODE_ENV', 'production')
  vi.stubEnv('RESEND_FROM_EMAIL', undefined)

  await expect(import('../../env.ts')).rejects.toMatchObject({
    issues: [
      expect.objectContaining({
        path: ['RESEND_FROM_EMAIL'],
        message: 'RESEND_FROM_EMAIL is required in production',
      }),
    ],
  })
})

it.each([
  '',
  'not-an-email',
])('rejects an invalid sender in production (%j)', async (sender) => {
  vi.stubEnv('NODE_ENV', 'production')
  vi.stubEnv('RESEND_FROM_EMAIL', sender)

  await expect(import('../../env.ts')).rejects.toMatchObject({
    issues: [expect.objectContaining({ path: ['RESEND_FROM_EMAIL'] })],
  })
})

it('loads a valid sender in production', async () => {
  vi.stubEnv('NODE_ENV', 'production')
  vi.stubEnv('RESEND_FROM_EMAIL', '  notifications@example.com  ')

  const { env } = await import('../../env.ts')
  expect(env.RESEND_FROM_EMAIL).toBe('notifications@example.com')
})

it.each([
  'development',
  'test',
])('allows the default sender in %s', async (mode) => {
  vi.stubEnv('NODE_ENV', mode)
  vi.stubEnv('RESEND_FROM_EMAIL', undefined)

  const { env } = await import('../../env.ts')
  expect(env.RESEND_FROM_EMAIL).toBeUndefined()
})
