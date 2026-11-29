import type { FastifyInstance, FastifyReply } from 'fastify'
import { hasZodFastifySchemaValidationErrors } from 'fastify-type-provider-zod'
import { env } from '../env.ts'
import { BadRequestError } from './errors/bad-request-error.ts'
import { ConflictError } from './errors/conflict-error.ts'
import { ForbiddenError } from './errors/forbidden-error.ts'
import { NotFoundError } from './errors/not-found-error.ts'
import { UnauthorizedError } from './errors/unauthorized-error.ts'

type FastifyErrorHandler = FastifyInstance['errorHandler']

export function sendRateLimitError(reply: FastifyReply) {
  const retryAfter = reply.getHeader('Retry-After')
  const message =
    retryAfter === undefined
      ? 'Too many requests'
      : `Too many requests, please try again in ${retryAfter} seconds`

  return reply.status(429).send({ message })
}

export const errorHandler: FastifyErrorHandler = (error, _, reply) => {
  if (hasZodFastifySchemaValidationErrors(error)) {
    return reply.status(400).send({
      statusCode: 400,
      message: 'Validation error',
      errors: error.validation.map(({ instancePath, message }) => ({
        path: instancePath.split('/').filter(Boolean),
        message,
      })),
    })
  }

  if (error instanceof BadRequestError) {
    return reply.status(400).send({ message: error.message })
  }

  if (error instanceof ConflictError) {
    return reply.status(409).send({ message: error.message })
  }

  if (error instanceof ForbiddenError) {
    return reply.status(403).send({ message: error.message })
  }

  if (error instanceof NotFoundError) {
    return reply.status(404).send({ message: error.message })
  }

  if (error instanceof UnauthorizedError) {
    return reply.status(401).send({ message: error.message })
  }

  if (
    typeof error === 'object' &&
    error !== null &&
    'statusCode' in error &&
    error.statusCode === 429
  ) {
    return sendRateLimitError(reply)
  }

  if (error instanceof Error && 'code' in error) {
    switch (error.code) {
      case 'FST_ERR_CTP_INVALID_JSON_BODY':
      case 'FST_ERR_CTP_EMPTY_JSON_BODY':
      case 'FST_ERR_CTP_INVALID_CONTENT_LENGTH':
        return reply.status(400).send({ message: error.message })
      case 'FST_ERR_CTP_INVALID_MEDIA_TYPE':
        return reply.status(415).send({ message: error.message })
    }
  }

  if (env.NODE_ENV !== 'production') {
    console.log(error)
  }

  // TODO: send error to some observalibity plataform

  return reply.status(500).send({ message: 'Internal server error' })
}
