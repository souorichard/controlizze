import { and, eq } from 'drizzle-orm'
import type { FastifyInstance } from 'fastify'
import fastifyPlugin from 'fastify-plugin'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { isEmailVerificationRequired } from '../../utils/is-email-verification-required.ts'
import { ForbiddenError } from '../errors/forbidden-error.ts'
import { UnauthorizedError } from '../errors/unauthorized-error.ts'

export const auth = fastifyPlugin(async (app: FastifyInstance) => {
  app.addHook('preHandler', async (request) => {
    request.getCurrentUserId = async () => {
      try {
        const { sub } = await request.jwtVerify<{ sub: string }>()

        return sub
      } catch {
        throw new UnauthorizedError('Invalid or expired token')
      }
    }

    request.verifyEmailVerification = async (
      userId,
      { allowGracePeriod = true } = {},
    ) => {
      const [user] = await db
        .select({
          emailVerifiedAt: schema.users.emailVerifiedAt,
          createdAt: schema.users.createdAt,
        })
        .from(schema.users)
        .where(eq(schema.users.id, userId))
        .limit(1)

      if (!user) {
        throw new UnauthorizedError('User not found')
      }

      const requiresVerification = allowGracePeriod
        ? isEmailVerificationRequired(user)
        : !user.emailVerifiedAt

      if (requiresVerification) {
        throw new ForbiddenError('Email verification required')
      }
    }

    request.getUserMembership = async (slug: string, userId: string) => {
      const [member] = await db
        .select({
          org: schema.organizations,
          membership: schema.members,
        })
        .from(schema.members)
        .innerJoin(
          schema.organizations,
          eq(schema.members.orgId, schema.organizations.id),
        )
        .where(
          and(
            eq(schema.members.userId, userId),
            eq(schema.organizations.slug, slug),
          ),
        )
        .limit(1)

      if (!member) {
        throw new ForbiddenError(`You are not a member of this organization`)
      }

      return {
        org: member.org,
        membership: member.membership,
      }
    }
  })
})
