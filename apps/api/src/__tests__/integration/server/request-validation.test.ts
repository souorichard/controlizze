import { afterEach, beforeEach, expect, it } from 'vitest'
import { createTestApp } from '../../helpers/app.ts'

let app: Awaited<ReturnType<typeof createTestApp>>

beforeEach(async () => {
  app = await createTestApp()
})

afterEach(async () => {
  await app.close()
})

it.each([
  ['GET', '/orgs/example/categories/invalid-uuid', 'categoryId'],
  ['PUT', '/orgs/example/recurrences/invalid-uuid', 'recurrenceId'],
  ['DELETE', '/orgs/example/recurrences/invalid-uuid', 'recurrenceId'],
] as const)('rejects an invalid UUID for %s %s', async (method, url, field) => {
  const response = await app.inject({
    method,
    url,
    payload:
      method === 'PUT'
        ? {
            title: 'Scheduled bill',
            type: 'EXPENSE',
            categoryId: '018f2df4-9c66-7d41-ae00-123456789abc',
            amount: 25,
            status: 'ACTIVE',
            frequency: 'MONTHLY',
            interval: 1,
            startDate: '2026-07-15T15:00:00.000Z',
          }
        : undefined,
  })

  expect(response.statusCode).toBe(400)
  expect(response.json()).toEqual({
    statusCode: 400,
    message: 'Validation error',
    errors: [{ path: [field], message: expect.any(String) }],
  })
})

it.each([
  'categories',
  'invites',
  'members',
  'recurrences',
  'transactions',
])('rejects fractional page and perPage values for %s', async (endpoint) => {
  const response = await app.inject(
    `/orgs/example/${endpoint}?page=1.5&perPage=5.5`,
  )

  expect(response.statusCode).toBe(400)
  expect(response.json()).toEqual({
    statusCode: 400,
    message: 'Validation error',
    errors: [
      { path: ['page'], message: expect.any(String) },
      { path: ['perPage'], message: expect.any(String) },
    ],
  })
})

it('rejects a fractional recent-transactions limit', async () => {
  const response = await app.inject(
    '/orgs/example/metrics/recent-transactions?limit=1.5',
  )

  expect(response.statusCode).toBe(400)
  expect(response.json()).toEqual({
    statusCode: 400,
    message: 'Validation error',
    errors: [{ path: ['limit'], message: expect.any(String) }],
  })
})
