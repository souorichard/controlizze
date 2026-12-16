import type { FastifyInstance } from 'fastify'
import { hasZodFastifySchemaValidationErrors } from 'fastify-type-provider-zod'
import z from 'zod'
import { accountProviderEnum } from '../../../db/schema/enums.ts'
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
