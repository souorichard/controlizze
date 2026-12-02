import { and, eq, gt } from 'drizzle-orm'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
import { hashToken } from '../../../utils/hash-token.ts'
import { BadRequestError } from '../../errors/bad-request-error.ts'

export const verifyEmail: FastifyPluginAsyncZod = async (app) => {
  app.post(
    '/',
    {
      schema: {
        tags: ['Authentication'],
        summary: 'Verify email',
        querystring: z.object({
          code: z.string(),
        }),
        response: {
          204: z.void(),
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

      const codeHash = hashToken(code)

      await db.transaction(async (tx) => {
        const [consumedToken] = await tx
          .delete(schema.tokens)
          .where(
            and(
              eq(schema.tokens.tokenHash, codeHash),
              eq(schema.tokens.type, 'email_verification'),
              gt(schema.tokens.expiresAt, new Date()),
            ),
          )
          .returning({ userId: schema.tokens.userId })

        if (!consumedToken) {
          throw new BadRequestError('Invalid or expired token')
        }

        await tx
          .update(schema.users)
          .set({
            emailVerifiedAt: new Date(),
          })
          .where(eq(schema.users.id, consumedToken.userId))
      })

      return reply.status(204).send()
    },
  )
}
