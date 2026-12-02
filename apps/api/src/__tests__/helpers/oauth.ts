import { createHash, randomBytes } from 'node:crypto'
import type { FastifyInstance } from 'fastify'
import supertest from 'supertest'
import { expect } from 'vitest'

export async function createTestOAuthAttempt(
  app: FastifyInstance,
  provider: 'google' | 'github',
  codeVerifier = randomBytes(32).toString('base64url'),
) {
  const codeChallenge = createHash('sha256')
    .update(codeVerifier, 'ascii')
    .digest('base64url')
  const result = await supertest(app.server)
    .post('/sessions/oauth/attempts')
    .send({ provider, codeChallenge })

  expect(result.status).toBe(201)
  expect(result.headers['cache-control']).toBe('no-store')
  expect(result.body.state).toMatch(/^[A-Za-z0-9_-]{43}$/)
  return { state: String(result.body.state), codeVerifier }
}
