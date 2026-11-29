import { recurrenceSchema } from '@controlizze/rbac'
import { and, eq } from 'drizzle-orm'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
import {
  calculateExecutionDateOnOrAfter,
  calculateNextExecutionDate,
} from '../../../services/recurrences/calculate-next-execution-date.ts'
import { getUserPermissions } from '../../../utils/get-user-permissions.ts'
import { BadRequestError } from '../../errors/bad-request-error.ts'
import { NotFoundError } from '../../errors/not-found-error.ts'
import { UnauthorizedError } from '../../errors/unauthorized-error.ts'
import { auth } from '../../middlewares/auth.ts'
import {
  amountInCentsSchema,
  frequencySchema,
  recurrenceDateSchema,
  recurrenceIntervalSchema,
  recurrenceStatusSchema,
  typeSchema,
} from '../../schemas.ts'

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
        body: z
          .object({
            title: z.string(),
            description: z.string().nullable().optional(),
            type: typeSchema,
            categoryId: z.uuid(),
            amount: amountInCentsSchema,
            status: recurrenceStatusSchema,
            frequency: frequencySchema,
            interval: recurrenceIntervalSchema,
            startDate: recurrenceDateSchema,
            endDate: recurrenceDateSchema.optional(),
          })
          .superRefine((data, ctx) => {
            if (data.endDate && data.endDate <= data.startDate) {
              ctx.addIssue({
                code: 'custom',
                message: 'The end date must be after the start date',
                path: ['endDate'],
              })
            }
          }),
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

      const { cannot } = getUserPermissions(userId, membership.role)

      const {
        title,
        description,
        type,
        categoryId,
        amount: amountInCents,
        status,
        frequency,
        interval,
        startDate,
        endDate,
      } = request.body

      const [category] = await db
        .select({
          id: schema.categories.id,
        })
        .from(schema.categories)
        .where(
          and(
            eq(schema.categories.id, categoryId),
            eq(schema.categories.orgId, org.id),
          ),
        )
        .limit(1)

      if (!category) {
        throw new NotFoundError('Category not found')
      }

      await db.transaction(async (tx) => {
        const [recurrence] = await tx
          .select({
            id: schema.recurrences.id,
            ownerId: schema.recurrences.ownerId,
            frequency: schema.recurrences.frequency,
            interval: schema.recurrences.interval,
            startDate: schema.recurrences.startDate,
            endDate: schema.recurrences.endDate,
            status: schema.recurrences.status,
            lastGeneratedAt: schema.recurrences.lastGeneratedAt,
          })
          .from(schema.recurrences)
          .where(
            and(
              eq(schema.recurrences.id, recurrenceId),
              eq(schema.recurrences.orgId, org.id),
            ),
          )
          .for('update')

        if (!recurrence) {
          throw new NotFoundError('Recurrence not found')
        }

        const authRecurrence = recurrenceSchema.parse(recurrence)

        if (cannot('update', authRecurrence)) {
          throw new UnauthorizedError(
            'You do not have permission to update this recurrence',
          )
        }

        const scheduleChanged =
          recurrence.frequency !== frequency ||
          recurrence.interval !== interval ||
          recurrence.startDate.getTime() !== startDate.getTime() ||
          recurrence.endDate?.getTime() !== endDate?.getTime()
        const resumed = recurrence.status !== 'ACTIVE' && status === 'ACTIVE'
        let nextExecutionDate: Date | undefined
        if (scheduleChanged || resumed) {
          const now = new Date()
          const referenceDate =
            recurrence.lastGeneratedAt && recurrence.lastGeneratedAt >= now
              ? new Date(recurrence.lastGeneratedAt.getTime() + 1)
              : now

          try {
            nextExecutionDate = calculateExecutionDateOnOrAfter(
              { startDate, frequency, interval },
              referenceDate,
            )
            calculateNextExecutionDate({
              date: nextExecutionDate,
              startDate,
              frequency,
              interval,
            })
          } catch (error) {
            if (error instanceof RangeError) {
              throw new BadRequestError(
                'Recurrence exceeds the supported date range',
              )
            }
            throw error
          }
        }

        await tx
          .update(schema.recurrences)
          .set({
            title,
            description,
            type,
            categoryId,
            amount: amountInCents,
            status,
            frequency,
            interval,
            startDate,
            endDate: endDate ?? null,
            nextExecutionDate,
          })
          .where(
            and(
              eq(schema.recurrences.id, recurrenceId),
              eq(schema.recurrences.orgId, org.id),
            ),
          )
      })

      return reply.status(204).send()
    },
  )
}
