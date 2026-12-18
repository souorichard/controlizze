import rateLimit from '@fastify/rate-limit'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { consumeOAuthAttempt } from '../../../services/auth/consume-oauth-attempt.ts'
import { createOAuthAttempt } from '../../../services/auth/create-oauth-attempt.ts'
import { sendRateLimitError } from '../../error-handler.ts'
import {
  oauthAttemptProofSchema,
  oauthDigestSchema,
  oauthErrorHandler,
  oauthProviderSchema,
} from './oauth-attempt.ts'

export const oauthAttemptsRoute: FastifyPluginAsyncZod = async (app) => {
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
      const state = await createOAuthAttempt(request.body)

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
      await consumeOAuthAttempt(request.body)
      return reply.status(204).send()
    },
  )
}
