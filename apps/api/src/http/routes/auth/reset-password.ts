import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { resetPassword as resetPasswordService } from '../../../services/auth/reset-password.ts'

export const resetPassword: FastifyPluginAsyncZod = async (app) => {
  app.post(
    '/',
    {
      schema: {
        tags: ['Authentication'],
        summary: 'Reset password',
        querystring: z.object({
          code: z.string(),
        }),
        body: z.object({
          password: z
            .string()
            .min(1, 'Password is required')
            .min(8, 'Password must be at least 8 characters'),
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
      const { code } = request.query
      const { password } = request.body
      await resetPasswordService({ code, password })

      return reply.status(204).send()
    },
  )
}
