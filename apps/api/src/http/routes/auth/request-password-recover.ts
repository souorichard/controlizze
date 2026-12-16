import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { requestPasswordRecover as requestPasswordRecoverService } from '../../../services/auth/request-password-recover.ts'

export const requestPasswordRecover: FastifyPluginAsyncZod = async (app) => {
  app.post(
    '/',
    {
      schema: {
        tags: ['Authentication'],
        summary: 'Request password recover',
        body: z.object({
          email: z.email('Invalid email address').min(1, 'Email is required'),
        }),
        response: {
          201: z.void(),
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
      await requestPasswordRecoverService(request.body)

      return reply.status(201).send()
    },
  )
}
