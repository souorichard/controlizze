import supertest from 'supertest'
import { describe, expect, it, vi } from 'vitest'
import { createTestApp } from '../../helpers/app.ts'

const mode = vi.hoisted(() => ({
  production: true,
  allowedOrigin: 'https://app.example.test',
}))
const { allowedOrigin } = mode
const externalOrigin = 'https://external.example.test'
const transactionPath = '/orgs/test-org/transactions/test-transaction'

vi.mock('../../../env.ts', async (importOriginal) => {
  const { env } = await importOriginal<typeof import('../../../env.ts')>()

  return {
    env: {
      ...env,
      WEB_URL: mode.allowedOrigin,
      get NODE_ENV() {
        return mode.production ? 'production' : env.NODE_ENV
      },
    },
  }
})

async function preflight(origin: string, method: string, production = true) {
  mode.production = production
  const app = await createTestApp()

  try {
    return await supertest(app.server)
      .options(transactionPath)
      .set('Origin', origin)
      .set('Access-Control-Request-Method', method)
      .set('Access-Control-Request-Headers', 'authorization, content-type')
  } finally {
    await app.close()
  }
}

describe('CORS preflight', () => {
  it('should allow PUT and the existing methods for the configured origin', async () => {
    const response = await preflight(allowedOrigin, 'PUT')

    expect(response.status).toBe(204)
    expect(response.headers['access-control-allow-origin']).toBe(allowedOrigin)
    expect(
      response.headers['access-control-allow-methods'].split(/,\s*/).sort(),
    ).toEqual(['DELETE', 'GET', 'OPTIONS', 'PATCH', 'POST', 'PUT'])
    expect(response.headers['access-control-allow-headers']).toBe(
      'authorization, content-type',
    )
    expect(response.headers.vary).toContain('Access-Control-Request-Headers')
    expect(response.headers['access-control-allow-credentials']).toBeUndefined()
    expect(response.headers['access-control-expose-headers']).toBeUndefined()
  })

  it('should advertise only the configured origin for an external origin in production', async () => {
    const response = await preflight(externalOrigin, 'PUT')

    expect(response.status).toBe(204)
    expect(response.headers['access-control-allow-origin']).toBe(allowedOrigin)
  })

  it('should keep an unsupported method out of the allowed methods', async () => {
    const response = await preflight(allowedOrigin, 'TRACE')

    expect(response.status).toBe(204)
    expect(
      response.headers['access-control-allow-methods'].split(/,\s*/),
    ).not.toContain('TRACE')
  })

  it('should retain wildcard origins outside production', async () => {
    const response = await preflight(externalOrigin, 'PUT', false)

    expect(response.status).toBe(204)
    expect(response.headers['access-control-allow-origin']).toBe('*')
    expect(
      response.headers['access-control-allow-methods'].split(/,\s*/),
    ).toContain('PUT')
    expect(response.headers['access-control-allow-credentials']).toBeUndefined()
  })
})
