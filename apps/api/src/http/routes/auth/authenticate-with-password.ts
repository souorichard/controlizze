import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { env } from '../../../env.ts'
import { authenticateWithPassword as authenticateWithPasswordService } from '../../../services/auth/authenticate-with-password.ts'

export const authenticateWithPassword: FastifyPluginAsyncZod = async (app) => {
  app.post(
    '/',
    {
      schema: {
        tags: ['Authentication'],
        summary: 'Authenticate with email and password',
        body: z.object({
          email: z.email('Invalid email address').min(1, 'Email is required'),
          password: z
            .string()
            .min(1, 'Password is required')
            .min(8, 'Password must be at least 8 characters'),
        }),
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
      const userId = await authenticateWithPasswordService(request.body)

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
