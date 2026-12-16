import { roleSchema } from '@controlizze/rbac'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { getInvite as getInviteService } from '../../../services/invites/get-invite.ts'
import { inviteStatusSchema } from '../../schemas.ts'

export const getInvite: FastifyPluginAsyncZod = async (app) => {
  app.get(
    '/',
    {
      schema: {
        tags: ['Invite'],
        summary: 'Get invite details',
        querystring: z.object({
          code: z.string(),
        }),
        response: {
          200: z.object({
            invite: z.object({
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
          }),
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

      const invite = await getInviteService({ code })

      return {
        invite,
      }
    },
  )
}
