import ky from 'ky'
import { expect, test } from 'vitest'
import { actionError } from './action-error'

async function mapResponse(response: Response) {
  const client = ky.create({ fetch: async () => response, retry: 0 })
  return await client.post('https://example.test').catch(actionError)
}

test('preserves the HTTP status and nested validation paths', async () => {
  const errors = [
    { path: ['items', '0', 'amount'], message: 'Expected an integer' },
    { path: [], message: 'Invalid request body' },
  ]

  const result = await mapResponse(
    Response.json(
      { statusCode: 400, message: 'Validation error', errors },
      { status: 400 },
    ),
  )

  expect(result).toStrictEqual({
    success: false,
    status: 400,
    message: 'Validation error',
    errors,
  })
})

test.each([
  '0',
  '30',
  'Wed, 21 Oct 2030 07:28:00 GMT',
])('preserves Retry-After as received (%s)', async (retryAfter) => {
  const result = await mapResponse(
    Response.json(
      { message: 'Too many requests' },
      { status: 429, headers: { 'Retry-After': retryAfter } },
    ),
  )

  expect(result).toStrictEqual({
    success: false,
    status: 429,
    message: 'Too many requests',
    retryAfter,
  })
})

test('keeps a valid message even when validation details are malformed', async () => {
  const result = await mapResponse(
    Response.json(
      {
        message: 'Validation error',
        errors: [{ path: 'email', message: 'Invalid email' }],
      },
      { status: 400 },
    ),
  )

  expect(result).toStrictEqual({
    success: false,
    status: 400,
    message: 'Validation error',
  })
})

test('uses the same generic message for a non-HTTP error and an unreadable response', async () => {
  const failure = await actionError(new Error('Private details'))
  expect(failure).toStrictEqual({
    success: false,
    message:
      'An unexpected error occurred. Please try again later or contact support if the problem persists.',
  })
  expect(
    await mapResponse(new Response('private details', { status: 500 })),
  ).toStrictEqual({
    ...failure,
    status: 500,
  })
})
