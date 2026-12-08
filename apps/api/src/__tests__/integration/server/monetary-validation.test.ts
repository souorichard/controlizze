import { asc } from 'drizzle-orm'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
import { createTestApp } from '../../helpers/app.ts'
import { authenticate } from '../../helpers/auth.ts'
import { cleanDatabase } from '../../helpers/db.ts'
import {
  makeCategory,
  makeOrganization,
  makeRecurrence,
  makeTransaction,
  makeUser,
} from '../../helpers/factories.ts'

let app: Awaited<ReturnType<typeof createTestApp>>

beforeEach(async () => {
  await cleanDatabase()
  app = await createTestApp()
})

afterEach(async () => {
  await app.close()
})

it.each([
  ['POST', 'transactions', 'transactionId'],
  ['PUT', 'transactions', 'transactionId'],
  ['POST', 'recurrences', 'recurrenceId'],
  ['PUT', 'recurrences', 'recurrenceId'],
] as const)('validates cents after conversion for %s %s', async (method, resource, idKey) => {
  const user = await makeUser()
  const org = await makeOrganization(user.id)
  const category = await makeCategory(user.id, org.id)
  const token = await authenticate(app)
  const table = schema[resource]
  const recurrence = resource === 'recurrences'
  const existing =
    method === 'PUT'
      ? recurrence
        ? await makeRecurrence(user.id, org.id, category.id)
        : await makeTransaction(user.id, org.id, { categoryId: category.id })
      : null
  const url = `/orgs/${org.slug}/${resource}${existing ? `/${existing.id}` : ''}`
  const request = (amount: number | string) =>
    app.inject({
      method,
      url,
      headers: { authorization: `Bearer ${token}` },
      payload: {
        title: 'Range fixture',
        categoryId: category.id,
        type: 'expense',
        amount,
        ...(recurrence
          ? {
              status: 'active',
              frequency: 'monthly',
              interval: 1,
              startDate: '2100-07-15T15:00:00.000Z',
            }
          : { status: 'pending' }),
      },
    })
  const persistedAmounts = () =>
    db
      .select({ id: table.id, amount: table.amount })
      .from(table)
      .orderBy(asc(table.id))

  const validAmounts: [number | string, number][] = [
    ['21474836.474', 2_147_483_647],
    [0.01, 1],
  ]
  if (!recurrence) {
    validAmounts.push([-21_474_836.484, -2_147_483_648], [-12.345, -1234])
  }

  for (const [amount, cents] of validAmounts) {
    const response = await request(amount)
    expect(response.statusCode).toBe(method === 'POST' ? 201 : 204)
    const id = existing?.id ?? response.json()[idKey]
    expect(await persistedAmounts()).toContainEqual({ id, amount: cents })
  }

  const before = await persistedAmounts()
  const invalidAmounts = [21_474_836.475, -21_474_836.49, 1e308]
  if (recurrence) {
    invalidAmounts.push(-21_474_836.484, -12.345, 0, 0.009)
  }

  for (const amount of invalidAmounts) {
    const response = await request(amount)
    expect(response.statusCode).toBe(400)
    expect(response.json()).toEqual({
      statusCode: 400,
      message: 'Validation error',
      errors: [{ path: ['amount'], message: expect.any(String) }],
    })
  }
  expect(await persistedAmounts()).toEqual(before)
})
