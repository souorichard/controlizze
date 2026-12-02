import { createHash } from 'node:crypto'
import { and, eq, gt, sql } from 'drizzle-orm'
import type { FastifyInstance } from 'fastify'
import { hasZodFastifySchemaValidationErrors } from 'fastify-type-provider-zod'
import z from 'zod'
import { db } from '../../../db/index.ts'
import { accountProviderEnum } from '../../../db/schema/enums.ts'
import { schema } from '../../../db/schema/index.ts'
import { hashToken } from '../../../utils/hash-token.ts'
import { errorHandler } from '../../error-handler.ts'
import { BadRequestError } from '../../errors/bad-request-error.ts'
import { ConflictError } from '../../errors/conflict-error.ts'

export const oauthProviderSchema = z.enum(accountProviderEnum.enumValues)
export const oauthDigestSchema = z.string().regex(/^[A-Za-z0-9_-]{43}$/)
export const oauthAttemptProofSchema = z.object({
  state: oauthDigestSchema,
  codeVerifier: z.string().regex(/^[A-Za-z0-9._~-]{43,128}$/),
})
export const oauthExchangeSchema = oauthAttemptProofSchema.extend({
  code: z.string().min(1).max(2048),
})

export async function consumeOAuthAttempt(
  provider: z.infer<typeof oauthProviderSchema>,
  { state, codeVerifier }: z.infer<typeof oauthAttemptProofSchema>,
) {
  const codeChallenge = createHash('sha256')
    .update(codeVerifier, 'ascii')
    .digest('base64url')
  const [attempt] = await db
    .delete(schema.oauthAttempts)
    .where(
      and(
        eq(schema.oauthAttempts.stateHash, hashToken(state)),
        eq(schema.oauthAttempts.provider, provider),
        eq(schema.oauthAttempts.codeChallenge, codeChallenge),
        gt(schema.oauthAttempts.expiresAt, sql`statement_timestamp()`),
      ),
    )
    .returning({ provider: schema.oauthAttempts.provider })

  return Boolean(attempt)
}

export const oauthErrorHandler: FastifyInstance['errorHandler'] = (
  error,
  request,
  reply,
) => {
  reply.header('Cache-Control', 'no-store')

  if (
    error instanceof BadRequestError ||
    error instanceof ConflictError ||
    hasZodFastifySchemaValidationErrors(error)
  ) {
    return errorHandler(error, request, reply)
  }

  if (
    typeof error === 'object' &&
    error !== null &&
    'statusCode' in error &&
    typeof error.statusCode === 'number' &&
    error.statusCode >= 400 &&
    error.statusCode < 500
  ) {
    if (error.statusCode === 429) return errorHandler(error, request, reply)

    return reply
      .status(error.statusCode)
      .send({ message: 'OAuth request rejected' })
  }

  request.log.error('OAuth request failed')
  return reply.status(500).send({ message: 'Internal server error' })
}
