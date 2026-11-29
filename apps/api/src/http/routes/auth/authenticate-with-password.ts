import { compare } from 'bcryptjs'
import { eq } from 'drizzle-orm'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
import { env } from '../../../env.ts'
import { isEmailVerificationRequired } from '../../../utils/is-email-verification-required.ts'
import { BadRequestError } from '../../errors/bad-request-error.ts'
import { ForbiddenError } from '../../errors/forbidden-error.ts'

// Match the bcrypt cost used when storing passwords.
const dummyPasswordHash =
  '$2b$08$/yrEYI4qx0v70qhB77xqlOiyWwcU2FSRIxtKhUVTBK3q3D8Nlc6ki'

export const authenticateWithPassword: FastifyPluginAsyncZod = async (app) => {
  app.post(
    '/',
    {
      schema: {
        tags: ['Authentication'],
        summary: 'Authenticate with email and password',
        body: z.object({
          email: z.email('Invalid email address').min(1, 'Email is required'),
          password: z
            .string()
            .min(1, 'Password is required')
            .min(8, 'Password must be at least 8 characters'),
        }),
        response: {
          200: z.object({
            token: z.string(),
          }),
        },
      },
      config: {
        rateLimit: {
          max: env.NODE_ENV === 'production' ? 8 : 0,
          timeWindow: '5 minutes',
        },
      },
    },
    async (request, reply) => {
      const { email, password } = request.body

      const [userFromEmail] = await db
        .select({
          id: schema.users.id,
          passwordHash: schema.users.passwordHash,
          emailVerifiedAt: schema.users.emailVerifiedAt,
          createdAt: schema.users.createdAt,
        })
        .from(schema.users)
        .where(eq(schema.users.email, email))
        .limit(1)

      const passwordMatches = await compare(
        password,
        userFromEmail?.passwordHash ?? dummyPasswordHash,
      )

      if (!userFromEmail?.passwordHash || !passwordMatches) {
        throw new BadRequestError('Invalid credentials')
      }

      if (isEmailVerificationRequired(userFromEmail)) {
        throw new ForbiddenError('Email verification is required')
      }

      const token = await reply.jwtSign(
        {
          sub: userFromEmail.id,
        },
        {
          sign: {
            expiresIn: '7d',
          },
        },
      )

      return reply.status(200).send({ token })
    },
  )
}
