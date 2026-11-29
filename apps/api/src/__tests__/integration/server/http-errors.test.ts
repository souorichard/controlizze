import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { afterEach, beforeEach, expect, it } from 'vitest'
import z from 'zod'
import { env } from '../../../env.ts'
import { buildApp } from '../../../http/app.ts'

let app: ReturnType<typeof buildApp>
let previousEnv: typeof env.NODE_ENV

beforeEach(() => {
  previousEnv = env.NODE_ENV
  env.NODE_ENV = 'production'
  app = buildApp()
})

afterEach(async () => {
  try {
    await app.close()
  } finally {
    env.NODE_ENV = previousEnv
  }
})

it.each([
  ['application/json', '{', 400],
  ['application/json', '', 400],
  ['application/x-unsupported', 'sample', 415],
] as const)('returns %s parser status for payload %j (%s)', async (contentType, payload, status) => {
  const response = await app.inject({
    method: 'POST',
    url: '/sessions',
    headers: { 'content-type': contentType },
    payload,
  })

  expect(response.statusCode).toBe(status)
  expect(response.json()).toEqual({ message: expect.any(String) })
})

it('preserves validation paths for a nested field and for the request body', async () => {
  app.withTypeProvider<ZodTypeProvider>().post(
    '/validation-probe',
    {
      schema: {
        body: z.object({ items: z.array(z.object({ count: z.int() })) }),
      },
    },
    async () => ({}),
  )

  const nested = await app.inject({
    method: 'POST',
    url: '/validation-probe',
    payload: { items: [{ count: 1.5 }] },
  })
  const root = await app.inject({
    method: 'POST',
    url: '/validation-probe',
    payload: [],
  })

  expect(nested.statusCode).toBe(400)
  expect(nested.json()).toEqual({
    statusCode: 400,
    message: 'Validation error',
    errors: [{ path: ['items', '0', 'count'], message: expect.any(String) }],
  })
  expect(root.statusCode).toBe(400)
  expect(root.json()).toEqual({
    statusCode: 400,
    message: 'Validation error',
    errors: [{ path: [], message: expect.any(String) }],
  })
})

it.each([
  ['GET', '/health', 200, 200],
  ['POST', '/sessions', 8, 400],
  ['POST', '/sessions/google', 8, 400],
  ['POST', '/sessions/github', 8, 400],
  ['POST', '/sessions/oauth/attempts', 30, 400],
  ['POST', '/sessions/oauth/attempts/cancel', 30, 400],
] as const)('returns the shared rate-limit response for %s %s', async (method, url, max, allowedStatus) => {
  const options = { method, url, payload: method === 'POST' ? {} : undefined }
  for (let request = 0; request < max; request++) {
    const allowed = await app.inject(options)
    expect(allowed.statusCode).toBe(allowedStatus)
  }

  const limited = await app.inject(options)
  const retryAfter = limited.headers['retry-after']

  expect(limited.statusCode).toBe(429)
  expect(Number(retryAfter)).toBeGreaterThan(0)
  expect(limited.json()).toEqual({
    message: `Too many requests, please try again in ${retryAfter} seconds`,
  })
  if (url.startsWith('/sessions/')) {
    expect(limited.headers['cache-control']).toBe('no-store')
  }
})

it('returns a generic 500 for unexpected internal errors', async () => {
  app.get('/internal-error-probe', async () => {
    throw new Error('Synthetic internal detail')
  })

  const response = await app.inject('/internal-error-probe')

  expect(response.statusCode).toBe(500)
  expect(response.json()).toEqual({ message: 'Internal server error' })
})
