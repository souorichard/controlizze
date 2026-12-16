import {
  inviteSchema,
  organizationSchema,
  roleSchema,
  roleValues,
} from '@controlizze/rbac'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { getInvites as getInvitesService } from '../../../services/invites/get-invites.ts'
import { getUserPermissions } from '../../../utils/get-user-permissions.ts'
import { ForbiddenError } from '../../errors/forbidden-error.ts'
import { auth } from '../../middlewares/auth.ts'
import {
  forbiddenResponseSchema,
  inviteStatusSchema,
  unauthorizedResponseSchema,
} from '../../schemas.ts'

export const getInvites: FastifyPluginAsyncZod = async (app) => {
  app.register(auth).get(
    '/',
    {
      schema: {
        tags: ['Invite'],
        summary: 'Get all organization invites',
        security: [{ bearerAuth: [] }],
        params: z.object({
          slug: z.string(),
        }),
        querystring: z.object({
          page: z.coerce.number().int().min(1).default(1),
          perPage: z.coerce.number().int().min(1).max(50).default(10),
        }),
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
                createdAt: z.date(),
              }),
            ),
            meta: z.object({
              page: z.number(),
              perPage: z.number(),
              total: z.number(),
              totalPages: z.number(),
            }),
          }),
          401: unauthorizedResponseSchema,
          403: forbiddenResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const { slug } = request.params
      const { page, perPage } = request.query

      const userId = await request.getCurrentUserId()
      await request.verifyEmailVerification(userId)
      const { org, membership } = await request.getUserMembership(slug, userId)

      const { can } = getUserPermissions(
        userId,
        membership.role,
        organizationSchema.parse(org),
      )
      const roles = roleValues.filter((role) =>
        can('read', inviteSchema.parse({ orgId: org.id, role })),
      )

      if (roles.length === 0) {
        throw new ForbiddenError(
          'You do not have permission to view invites in this organization',
        )
      }

      const { invites, total } = await getInvitesService({
        organizationId: org.id,
        roles,
        page,
        perPage,
      })

      return {
        invites,
        meta: {
          page,
          perPage,
          total,
          totalPages: Math.ceil(total / perPage),
        },
      }
    },
  )
}
