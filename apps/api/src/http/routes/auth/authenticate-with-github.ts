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

export const authenticateWithGithub: FastifyPluginAsyncZod = async (app) => {
  app.post(
    '/',
    {
      errorHandler: oauthErrorHandler,
      schema: {
        tags: ['Authentication'],
        summary: 'Authenticate with Github',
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
      const provider = 'GITHUB'

      if (!(await consumeOAuthAttempt(provider, request.body))) {
        throw new BadRequestError('Invalid or expired OAuth attempt')
      }

      const signal = AbortSignal.timeout(10_000)
      const tokenResponse = await fetch(
        'https://github.com/login/oauth/access_token',
        {
          method: 'POST',
          headers: { Accept: 'application/json' },
          body: new URLSearchParams({
            client_id: env.GITHUB_CLIENT_ID,
            client_secret: env.GITHUB_CLIENT_SECRET,
            redirect_uri: new URL('/api/auth/callback/github', env.WEB_URL)
              .href,
            code,
            code_verifier: codeVerifier,
          }),
          redirect: 'error',
          signal,
        },
      ).catch(() => null)
      const tokenData: unknown = await tokenResponse?.json().catch(() => null)
      const rejection = z
        .object({
          error: z.enum([
            'bad_verification_code',
            'access_denied',
            'unverified_user_email',
          ]),
        })
        .safeParse(tokenData)

      if (
        rejection.success &&
        (tokenResponse?.ok ||
          tokenResponse?.status === 400 ||
          tokenResponse?.status === 403)
      ) {
        if (rejection.data.error === 'unverified_user_email') {
          throw new BadRequestError('A verified email is required')
        }

        throw new BadRequestError('Invalid or expired OAuth code')
      }

      const tokenResult = z
        .object({
          access_token: z.string().min(1),
          token_type: z.string().toLowerCase().pipe(z.literal('bearer')),
          scope: z.string(),
          error: z.never().optional(),
        })
        .safeParse(tokenData)

      if (!tokenResponse?.ok || !tokenResult.success) {
        throw new Error('GitHub OAuth token exchange failed')
      }

      const headers = {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${tokenResult.data.access_token}`,
      }
      const profileResponse = await fetch('https://api.github.com/user', {
        headers,
        redirect: 'error',
        signal,
      }).catch(() => null)
      const profile = z
        .object({
          id: z.number().int().positive().transform(String),
          name: z.string().nullish().catch(null),
          avatar_url: z.url().nullish().catch(null),
        })
        .safeParse(await profileResponse?.json().catch(() => null))

      if (!profileResponse?.ok || !profile.success) {
        throw new Error('GitHub OAuth profile request failed')
      }

      const {
        id: providerAccountId,
        name,
        avatar_url: avatarUrl,
      } = profile.data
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
        const scopes = tokenResult.data.scope
          .split(',')
          .map((scope) => scope.trim())

        if (!scopes.includes('user:email') && !scopes.includes('user')) {
          throw new BadRequestError('GitHub email access is required')
        }

        let email: string | undefined

        for (let page = 1; ; page++) {
          const emailsResponse = await fetch(
            `https://api.github.com/user/emails?per_page=100&page=${page}`,
            { headers, redirect: 'error', signal },
          ).catch(() => null)
          const emails = z
            .array(
              z.object({
                email: z.email().catch(''),
                primary: z.boolean(),
                verified: z.boolean(),
              }),
            )
            .safeParse(await emailsResponse?.json().catch(() => null))

          if (!emailsResponse?.ok || !emails.success) {
            throw new Error('GitHub OAuth email request failed')
          }

          const primary = emails.data.find((address) => address.primary)

          if (primary) {
            email = primary.verified ? primary.email : undefined
            break
          }

          if (!emailsResponse.headers.get('link')?.includes('rel="next"')) break
        }

        if (!email) {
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
