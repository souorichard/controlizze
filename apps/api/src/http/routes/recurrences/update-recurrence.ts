import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { auth } from '../../middlewares/auth.ts'
import { applyRecurrenceUpdate } from './apply-recurrence-update.ts'
import { updateRecurrenceBodySchema } from './recurrence-schemas.ts'

export const updateRecurrence: FastifyPluginAsyncZod = async (app) => {
  app.register(auth).put(
    '/',
    {
      schema: {
        tags: ['Recurrence'],
        summary: 'Update recurrence',
        security: [{ bearerAuth: [] }],
        params: z.object({
          slug: z.string(),
          recurrenceId: z.uuid(),
        }),
        body: updateRecurrenceBodySchema,
        response: {
          204: z.void(),
        },
      },
    },
    async (request, reply) => {
      const { slug, recurrenceId } = request.params
      const userId = await request.getCurrentUserId()
      await request.verifyEmailVerification(userId)
      const { org, membership } = await request.getUserMembership(slug, userId)

      await applyRecurrenceUpdate({
        orgId: org.id,
        recurrenceId,
        userId,
        role: membership.role,
        changes: request.body,
      })

      return reply.status(204).send()
    },
  )
}
