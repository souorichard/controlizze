import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { verifyEmail } from '../../../services/auth/verify-email.ts'

export const verifyEmailRoute: FastifyPluginAsyncZod = async (app) => {
  app.post(
    '/',
    {
      schema: {
        tags: ['Authentication'],
        summary: 'Verify email',
        querystring: z.object({
          code: z.string(),
        }),
        response: {
          204: z.void(),
        },
      },
      config: {
        rateLimit: {
          max: 5,
          timeWindow: '5 minutes',
        },
      },
    },
    async (request, reply) => {
      await verifyEmail(request.query)

      return reply.status(204).send()
    },
  )
}
