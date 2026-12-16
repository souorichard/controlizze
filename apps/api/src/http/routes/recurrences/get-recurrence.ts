import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { getRecurrence as getRecurrenceService } from '../../../services/recurrences/get-recurrence.ts'
import { getUserPermissions } from '../../../utils/get-user-permissions.ts'
import { ForbiddenError } from '../../errors/forbidden-error.ts'
import { auth } from '../../middlewares/auth.ts'
import {
  formatRecurrence,
  recurrenceResponseSchema,
} from './recurrence-schemas.ts'

export const getRecurrence: FastifyPluginAsyncZod = async (app) => {
  app.register(auth).get(
    '/',
    {
      schema: {
        tags: ['Recurrence'],
        summary: 'Get organization recurrence details',
        security: [{ bearerAuth: [] }],
        params: z.object({
          slug: z.string(),
          recurrenceId: z.uuid(),
        }),
        response: {
          200: z.object({
            recurrence: recurrenceResponseSchema,
          }),
        },
      },
    },
    async (request, reply) => {
      const { slug, recurrenceId } = request.params

      const userId = await request.getCurrentUserId()
      await request.verifyEmailVerification(userId)
      const { org, membership } = await request.getUserMembership(slug, userId)

      const { cannot } = getUserPermissions(userId, membership.role)

      if (cannot('read', 'Recurrence')) {
        throw new ForbiddenError(
          'You do not have permission to view this recurrence in this organization',
        )
      }

      const recurrence = await getRecurrenceService({
        organizationId: org.id,
        recurrenceId,
      })

      return { recurrence: formatRecurrence(recurrence) }
    },
  )
}
