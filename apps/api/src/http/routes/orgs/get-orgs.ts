import { roleSchema } from '@controlizze/rbac'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { getOrgs as getOrgsService } from '../../../services/orgs/get-orgs.ts'
import { auth } from '../../middlewares/auth.ts'

export const getOrgs: FastifyPluginAsyncZod = async (app) => {
  app.register(auth).get(
    '/',
    {
      schema: {
        tags: ['Organization'],
        summary: 'Get organizations where user is a member',
        security: [{ bearerAuth: [] }],
        response: {
          200: z.object({
            orgs: z.array(
              z.object({
                id: z.uuid(),
                name: z.string(),
                slug: z.string(),
                avatarUrl: z.string().nullable(),
                role: roleSchema,
                isOwner: z.boolean(),
              }),
            ),
          }),
        },
      },
    },
    async (request, reply) => {
      const userId = await request.getCurrentUserId()
      await request.verifyEmailVerification(userId)

      const orgs = await getOrgsService({ userId })

      return { orgs }
    },
  )
}
