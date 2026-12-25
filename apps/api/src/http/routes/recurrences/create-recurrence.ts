import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { createRecurrence } from '../../../services/recurrences/create-recurrence.ts'
import { requireRecurrenceWriteAccess } from '../../../services/recurrences/require-recurrence-write-access.ts'
import { auth } from '../../middlewares/auth.ts'
import { createRecurrenceBodySchema } from './recurrence-schemas.ts'

export const createRecurrenceRoute: FastifyPluginAsyncZod = async (app) => {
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

      requireRecurrenceWriteAccess(userId, membership.role, 'create')

      const { status, ...details } = request.body
      const recurrence = await createRecurrence({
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
