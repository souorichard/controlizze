import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { env } from '../../../env.ts'
import { authenticateWithGoogle as authenticateWithGoogleService } from '../../../services/auth/authenticate-with-google.ts'
import { oauthErrorHandler, oauthExchangeSchema } from './oauth-attempt.ts'

export const authenticateWithGoogle: FastifyPluginAsyncZod = async (app) => {
  app.post(
    '/',
    {
      errorHandler: oauthErrorHandler,
      schema: {
        tags: ['Authentication'],
        summary: 'Authenticate with Google',
        body: oauthExchangeSchema,
        response: {
          200: z.object({
            token: z.string(),
          }),
        },
      },
      config: {
        rateLimit: {
          max: env.NODE_ENV === 'production' ? 8 : 0,
          timeWindow: '5 minutes',
        },
      },
    },
    async (request, reply) => {
      reply.header('Cache-Control', 'no-store')
      const userId = await authenticateWithGoogleService(request.body)

      const token = await reply.jwtSign(
        {
          sub: userId,
        },
        {
          sign: {
            expiresIn: '7d',
          },
        },
      )

      return reply.status(200).send({ token })
    },
  )
}
