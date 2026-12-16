import { roleSchema } from '@controlizze/rbac'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { createInvite as createInviteService } from '../../../services/invites/create-invite.ts'
import { auth } from '../../middlewares/auth.ts'
import {
  forbiddenResponseSchema,
  unauthorizedResponseSchema,
} from '../../schemas.ts'

export const createInvite: FastifyPluginAsyncZod = async (app) => {
  app.register(auth).post(
    '/',
    {
      schema: {
        tags: ['Invite'],
        summary: 'Create a new invite',
        security: [{ bearerAuth: [] }],
        params: z.object({
          slug: z.string(),
        }),
        body: z.object({
          email: z.email('Invalid email address').min(1, 'Email is required'),
          role: roleSchema,
        }),
        response: {
          201: z.object({
            inviteId: z.uuid(),
          }),
          401: unauthorizedResponseSchema,
          403: forbiddenResponseSchema,
          502: z.object({
            inviteId: z.uuid(),
            message: z.string(),
          }),
        },
      },
    },
    async (request, reply) => {
      const { slug } = request.params

      const userId = await request.getCurrentUserId()
      await request.verifyEmailVerification(userId)
      const { inviteId, emailAccepted } = await createInviteService({
        slug,
        userId,
        ...request.body,
      })

      if (!emailAccepted) {
        return reply.status(502).send({
          inviteId,
          message: 'Invite created, but email delivery could not be confirmed',
        })
      }

      return reply.status(201).send({
        inviteId,
      })
    },
  )
}
