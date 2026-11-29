import { and, eq } from 'drizzle-orm'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'
import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
import { env } from '../../../env.ts'
import { BadRequestError } from '../../errors/bad-request-error.ts'
import { ConflictError } from '../../errors/conflict-error.ts'
import {
  consumeOAuthAttempt,
  oauthErrorHandler,
  oauthExchangeSchema,
} from './oauth-attempt.ts'

export const authenticateWithGoogle: FastifyPluginAsyncZod = async (app) => {
  app.post(
    '/',
    {
      errorHandler: oauthErrorHandler,
      schema: {
        tags: ['Authentication'],
        summary: 'Authenticate with Google',
        body: oauthExchangeSchema,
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
          errorResponseBuilder: (_, context) => ({
            message: `Too many requests, please try again in ${Math.ceil(context.ttl / 1000)} seconds`,
          }),
        },
      },
    },
    async (request, reply) => {
      reply.header('Cache-Control', 'no-store')
      const { code, codeVerifier } = request.body
      const provider = 'GOOGLE'

      if (!(await consumeOAuthAttempt(provider, request.body))) {
        throw new BadRequestError('Invalid or expired OAuth attempt')
      }

      const signal = AbortSignal.timeout(10_000)
      const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: new URLSearchParams({
          client_id: env.GOOGLE_CLIENT_ID,
          client_secret: env.GOOGLE_CLIENT_SECRET,
          redirect_uri: new URL('/api/auth/callback/google', env.WEB_URL).href,
          code,
          code_verifier: codeVerifier,
          grant_type: 'authorization_code',
        }),
        redirect: 'error',
        signal,
      }).catch(() => null)
      const tokenData: unknown = await tokenResponse?.json().catch(() => null)
      const rejection = z
        .object({ error: z.enum(['invalid_grant', 'access_denied']) })
        .safeParse(tokenData)

      if (
        rejection.success &&
        (tokenResponse?.ok || tokenResponse?.status === 400)
      ) {
        throw new BadRequestError('Invalid or expired OAuth code')
      }

      const tokenResult = z
        .object({
          access_token: z.string().min(1),
          token_type: z.string().toLowerCase().pipe(z.literal('bearer')),
          error: z.never().optional(),
        })
        .safeParse(tokenData)

      if (!tokenResponse?.ok || !tokenResult.success) {
        throw new Error('Google OAuth token exchange failed')
      }

      const profileResponse = await fetch(
        'https://www.googleapis.com/oauth2/v2/userinfo',
        {
          headers: { Authorization: `Bearer ${tokenResult.data.access_token}` },
          redirect: 'error',
          signal,
        },
      ).catch(() => null)
      const profile = z
        .object({
          id: z.string().min(1),
          name: z.string().nullish().catch(null),
          email: z.email().nullish().catch(null),
          verified_email: z.boolean().optional().catch(false),
          picture: z.url().nullish().catch(null),
        })
        .safeParse(await profileResponse?.json().catch(() => null))

      if (!profileResponse?.ok || !profile.success) {
        throw new Error('Google OAuth profile request failed')
      }

      const { id: providerAccountId, name, picture: avatarUrl } = profile.data
      const accountQuery = db
        .select({ userId: schema.authAccounts.userId })
        .from(schema.authAccounts)
        .where(
          and(
            eq(schema.authAccounts.provider, provider),
            eq(schema.authAccounts.providerAccountId, providerAccountId),
          ),
        )
        .limit(1)

      const [linkedAccount] = await accountQuery.execute()
      let userId = linkedAccount?.userId

      if (!userId) {
        const { email, verified_email: emailVerified } = profile.data

        if (!email || emailVerified !== true) {
          throw new BadRequestError('A verified email is required')
        }

        try {
          userId = await db.transaction(async (tx) => {
            const [user] = await tx
              .insert(schema.users)
              .values({ name, email, avatarUrl })
              .onConflictDoNothing({ target: schema.users.email })
              .returning({ id: schema.users.id })

            if (!user)
              throw new ConflictError('A user with this email already exists')

            const [account] = await tx
              .insert(schema.authAccounts)
              .values({ provider, providerAccountId, userId: user.id })
              .onConflictDoNothing({
                target: [
                  schema.authAccounts.provider,
                  schema.authAccounts.providerAccountId,
                ],
              })
              .returning({ id: schema.authAccounts.id })

            if (!account)
              throw new ConflictError('This OAuth account is already linked')

            return user.id
          })
        } catch (error) {
          if (!(error instanceof ConflictError)) throw error

          const [account] = await accountQuery.execute()

          if (!account) throw error

          userId = account.userId
        }
      }

      const token = await reply.jwtSign(
        {
          sub: userId,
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
