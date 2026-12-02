import { and, eq, gt } from 'drizzle-orm'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
import { hashToken } from '../../../utils/hash-token.ts'
import { BadRequestError } from '../../errors/bad-request-error.ts'
import { NotFoundError } from '../../errors/not-found-error.ts'
import { auth } from '../../middlewares/auth.ts'

export const acceptInvite: FastifyPluginAsyncZod = async (app) => {
  app.register(auth).post(
    '/',
    {
      schema: {
        tags: ['Invite'],
        summary: 'Accept invite',
        security: [{ bearerAuth: [] }],
        querystring: z.object({
          code: z.string(),
        }),
        response: {
          204: z.void(),
        },
      },
    },
    async (request, reply) => {
      const { code } = request.query

      const codeHash = hashToken(code)

      const userId = await request.getCurrentUserId()

      const [invite] = await db
        .select({ id: schema.invites.id, email: schema.invites.email })
        .from(schema.invites)
        .where(
          and(
            eq(schema.invites.tokenHash, codeHash),
            eq(schema.invites.status, 'pending'),
            gt(schema.invites.expiresAt, new Date()),
          ),
        )
        .limit(1)

      if (!invite) {
        throw new BadRequestError('Invalid or expired invite')
      }

      const [user] = await db
        .select({
          id: schema.users.id,
          email: schema.users.email,
        })
        .from(schema.users)
        .where(eq(schema.users.id, userId))
        .limit(1)

      if (!user) {
        throw new NotFoundError('User not found')
      }

      if (invite.email !== user.email) {
        throw new BadRequestError('This invite belongs to another user')
      }

      await db.transaction(async (tx) => {
        const [acceptedInvite] = await tx
          .update(schema.invites)
          .set({ status: 'accepted' })
          .where(
            and(
              eq(schema.invites.id, invite.id),
              eq(schema.invites.tokenHash, codeHash),
              eq(schema.invites.email, user.email),
              eq(schema.invites.status, 'pending'),
              gt(schema.invites.expiresAt, new Date()),
            ),
          )
          .returning({
            role: schema.invites.role,
            orgId: schema.invites.orgId,
          })

        if (!acceptedInvite) {
          throw new BadRequestError('Invalid or expired invite')
        }

        await tx.insert(schema.members).values({
          role: acceptedInvite.role,
          userId,
          orgId: acceptedInvite.orgId,
        })
      })

      return reply.status(204).send()
    },
  )
}
