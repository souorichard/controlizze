import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { createRecurrence as createRecurrenceService } from '../../../services/recurrences/create-recurrence.ts'
import { getUserPermissions } from '../../../utils/get-user-permissions.ts'
import { ForbiddenError } from '../../errors/forbidden-error.ts'
import { auth } from '../../middlewares/auth.ts'
import { createRecurrenceBodySchema } from './recurrence-schemas.ts'

export const createRecurrence: FastifyPluginAsyncZod = async (app) => {
  app.register(auth).post(
    '/',
    {
      schema: {
        tags: ['Recurrence'],
        summary: 'Create a new recurrence',
        security: [{ bearerAuth: [] }],
        params: z.object({
          slug: z.string(),
        }),
        body: createRecurrenceBodySchema,
        response: {
          201: z.object({
            recurrenceId: z.uuid(),
          }),
        },
      },
    },
    async (request, reply) => {
      const { slug } = request.params

      const userId = await request.getCurrentUserId()
      await request.verifyEmailVerification(userId)
      const { org, membership } = await request.getUserMembership(slug, userId)

      const { cannot } = getUserPermissions(userId, membership.role)

      if (cannot('create', 'Recurrence')) {
        throw new ForbiddenError(
          'You do not have permission to create recurrences',
        )
      }

      const { status, ...details } = request.body
      const recurrence = await createRecurrenceService({
        organizationId: org.id,
        userId,
        status,
        details,
      })

      return reply.status(201).send({
        recurrenceId: recurrence.id,
      })
    },
  )
}
