import { and, count, desc, eq, ilike } from 'drizzle-orm'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
import { getUserPermissions } from '../../../utils/get-user-permissions.ts'
import { ForbiddenError } from '../../errors/forbidden-error.ts'
import { auth } from '../../middlewares/auth.ts'
import {
  frequencySchema,
  recurrenceStatusSchema,
  typeSchema,
} from '../../schemas.ts'
import {
  formatRecurrence,
  recurrenceResponseSchema,
} from './recurrence-schemas.ts'

export const getRecurrences: FastifyPluginAsyncZod = async (app) => {
  app.register(auth).get(
    '/',
    {
      schema: {
        tags: ['Recurrence'],
        summary: 'Get organization recurrences',
        security: [{ bearerAuth: [] }],
        params: z.object({
          slug: z.string(),
        }),
        querystring: z.object({
          title: z
            .string()
            .min(3, 'Termo de busca deve ter pelo menos 3 caracteres')
            .optional(),
          type: typeSchema.optional(),
          status: recurrenceStatusSchema.optional(),
          frequency: frequencySchema.optional(),
          categorySlug: z.string().optional(),
          page: z.coerce.number().int().min(1).default(1),
          perPage: z.coerce.number().int().min(1).max(50).default(10),
        }),
        response: {
          200: z.object({
            recurrences: z.array(recurrenceResponseSchema),
            meta: z.object({
              page: z.number(),
              perPage: z.number(),
              total: z.number(),
              totalPages: z.number(),
            }),
          }),
        },
      },
    },
    async (request, reply) => {
      const { slug } = request.params
      const { title, type, status, frequency, categorySlug, page, perPage } =
        request.query

      const userId = await request.getCurrentUserId()
      await request.verifyEmailVerification(userId)
      const { org, membership } = await request.getUserMembership(slug, userId)

      const { cannot } = getUserPermissions(userId, membership.role)

      if (cannot('read', 'Recurrence')) {
        throw new ForbiddenError(
          'You do not have permission to view recurrences in this organization',
        )
      }

      const filters = and(
        eq(schema.recurrences.orgId, org.id),
        title ? ilike(schema.recurrences.title, `%${title}%`) : undefined,
        type ? eq(schema.recurrences.type, type) : undefined,
        status ? eq(schema.recurrences.status, status) : undefined,
        frequency ? eq(schema.recurrences.frequency, frequency) : undefined,
        categorySlug ? eq(schema.categories.slug, categorySlug) : undefined,
      )

      const [{ total }] = await db
        .select({ total: count() })
        .from(schema.recurrences)
        .leftJoin(
          schema.categories,
          eq(schema.recurrences.categoryId, schema.categories.id),
        )
        .where(filters)

      const recurrences = await db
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
        .where(filters)
        .limit(perPage)
        .offset((page - 1) * perPage)
        .orderBy(
          desc(schema.recurrences.createdAt),
          desc(schema.recurrences.id),
        )

      return {
        recurrences: recurrences.map(formatRecurrence),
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
