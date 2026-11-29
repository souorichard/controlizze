import { randomBytes } from 'node:crypto'
import rateLimit from '@fastify/rate-limit'
import { lte, sql } from 'drizzle-orm'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
import { hashToken } from '../../../utils/hash-token.ts'
import { sendRateLimitError } from '../../error-handler.ts'
import {
  consumeOAuthAttempt,
  oauthAttemptProofSchema,
  oauthDigestSchema,
  oauthErrorHandler,
  oauthProviderSchema,
} from './oauth-attempt.ts'

export const oauthAttempts: FastifyPluginAsyncZod = async (app) => {
  if (!app.hasDecorator('createRateLimit')) {
    await app.register(rateLimit, { global: false })
  }

  app.setErrorHandler(oauthErrorHandler)
  const limit = app.createRateLimit({ max: 30, timeWindow: '1 minute' })

  app.addHook('onRequest', async (request, reply) => {
    reply.header('Cache-Control', 'no-store')
    const result = await limit(request)

    if (!result.isAllowed && result.isExceeded) {
      reply.header('Retry-After', result.ttlInSeconds)
      return sendRateLimitError(reply)
    }
  })

  app.post(
    '/',
    {
      config: { rateLimit: false },
      schema: {
        tags: ['Authentication'],
        body: z.object({
          provider: oauthProviderSchema,
          codeChallenge: oauthDigestSchema,
        }),
        response: { 201: z.object({ state: oauthDigestSchema }) },
      },
    },
    async (request, reply) => {
      const { provider, codeChallenge } = request.body
      const state = randomBytes(32).toString('base64url')

      await db
        .delete(schema.oauthAttempts)
        .where(lte(schema.oauthAttempts.expiresAt, sql`statement_timestamp()`))
      await db.insert(schema.oauthAttempts).values({
        stateHash: hashToken(state),
        provider,
        codeChallenge,
        expiresAt: sql`statement_timestamp() + interval '10 minutes'`,
      })

      return reply.status(201).send({ state })
    },
  )

  app.post(
    '/cancel',
    {
      config: { rateLimit: false },
      schema: {
        tags: ['Authentication'],
        body: oauthAttemptProofSchema.extend({ provider: oauthProviderSchema }),
        response: { 204: z.void() },
      },
    },
    async (request, reply) => {
      await consumeOAuthAttempt(request.body.provider, request.body)
      return reply.status(204).send()
    },
  )
}
