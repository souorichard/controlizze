import { and, eq } from 'drizzle-orm'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
import { getUserPermissions } from '../../../utils/get-user-permissions.ts'
import { ForbiddenError } from '../../errors/forbidden-error.ts'
import { NotFoundError } from '../../errors/not-found-error.ts'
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

      const [recurrence] = await db
        .select({
          id: schema.recurrences.id,
          title: schema.recurrences.title,
          description: schema.recurrences.description,
          type: schema.recurrences.type,
          category: {
            id: schema.categories.id,
            name: schema.categories.name,
            color: schema.categories.color,
          },
          amount: schema.recurrences.amount,
          status: schema.recurrences.status,
          frequency: schema.recurrences.frequency,
          interval: schema.recurrences.interval,
          startDate: schema.recurrences.startDate,
          endDate: schema.recurrences.endDate,
          nextExecutionDate: schema.recurrences.nextExecutionDate,
          lastGeneratedAt: schema.recurrences.lastGeneratedAt,
          owner: {
            id: schema.users.id,
            name: schema.users.name,
            avatarUrl: schema.users.avatarUrl,
          },
          createdAt: schema.recurrences.createdAt,
        })
        .from(schema.recurrences)
        .leftJoin(
          schema.categories,
          eq(schema.recurrences.categoryId, schema.categories.id),
        )
        .innerJoin(
          schema.users,
          eq(schema.recurrences.ownerId, schema.users.id),
        )
        .where(
          and(
            eq(schema.recurrences.orgId, org.id),
            eq(schema.recurrences.id, recurrenceId),
          ),
        )
        .limit(1)

      if (!recurrence) {
        throw new NotFoundError('Recurrence not found')
      }

      return { recurrence: formatRecurrence(recurrence) }
    },
  )
}
