import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { resendVerification as resendVerificationService } from '../../../services/auth/resend-verification.ts'

export const resendVerification: FastifyPluginAsyncZod = async (app) => {
  app.post(
    '/',
    {
      schema: {
        tags: ['Authentication'],
        summary: 'Resend email verification',
        body: z.object({
          email: z.email('Invalid email address'),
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
      await resendVerificationService(request.body)

      return reply.status(201).send()
    },
  )
}
