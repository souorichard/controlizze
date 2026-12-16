import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { createAccount as createAccountService } from '../../../services/auth/create-account.ts'

export const createAccount: FastifyPluginAsyncZod = async (app) => {
  app.post(
    '/',
    {
      schema: {
        tags: ['Authentication'],
        summary: 'Create a new account',
        body: z.object({
          name: z.string().min(1, 'Name is required'),
          email: z.email('Invalid email address').min(1, 'Email is required'),
          password: z
            .string()
            .min(1, 'Password is required')
            .min(8, 'Password must be at least 8 characters'),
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
      await createAccountService(request.body)

      return reply.status(201).send()
    },
  )
}
