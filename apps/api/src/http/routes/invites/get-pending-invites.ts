import { roleSchema } from '@controlizze/rbac'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { getPendingInvites as getPendingInvitesService } from '../../../services/invites/get-pending-invites.ts'
import { auth } from '../../middlewares/auth.ts'
import {
  forbiddenResponseSchema,
  inviteStatusSchema,
  unauthorizedResponseSchema,
} from '../../schemas.ts'

export const getPendingInvites: FastifyPluginAsyncZod = async (app) => {
  app.register(auth).get(
    '/',
    {
      schema: {
        tags: ['Invite'],
        summary: 'Get all user pending invites',
        security: [{ bearerAuth: [] }],
        response: {
          200: z.object({
            invites: z.array(
              z.object({
                id: z.uuid(),
                email: z.email(),
                role: roleSchema,
                status: inviteStatusSchema,
                expiresAt: z.date(),
                author: z
                  .object({
                    id: z.uuid(),
                    name: z.string().nullable(),
                    avatarUrl: z.url().nullable(),
                  })
                  .nullable(),
                org: z.object({
                  name: z.string(),
                }),
                createdAt: z.date(),
              }),
            ),
          }),
          401: unauthorizedResponseSchema,
          403: forbiddenResponseSchema,
        },
      },
    },
    async (request) => {
      const userId = await request.getCurrentUserId()
      await request.verifyEmailVerification(userId, { allowGracePeriod: false })

      const invites = await getPendingInvitesService({ userId })

      return {
        invites,
      }
    },
  )
}
