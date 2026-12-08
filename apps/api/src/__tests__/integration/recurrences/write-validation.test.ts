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
  'POST',
  'PUT',
] as const)('rejects invalid titles and civil dates on %s without writing', async (method) => {
  const user = await makeUser()
  const org = await makeOrganization(user.id)
  const category = await makeCategory(user.id, org.id)
  const startDate = '2026-06-30T09:00:00'
  const existing =
    method === 'PUT' ? await makeRecurrence(user.id, org.id, category.id) : null
  const token = await authenticate(app)
  const validBody = {
    title: 'Office costs',
    categoryId: category.id,
    type: 'expense',
    status: 'active',
    amount: 50,
    frequency: 'monthly',
    interval: 1,
    startDate,
  }

  for (const [field, value] of [
    ['title', ''],
    ['title', ' \t '],
    ['startDate', '2026-02-31'],
    ['startDate', '2026-02-31T09:00:00-03:00'],
    ['startDate', '2026-06-30T24:00:00'],
    ['startDate', 0],
    ['endDate', '2026-07-32'],
    ['endDate', startDate],
    ['endDate', null],
  ] as const) {
    const response = await app.inject({
      method,
      url: `/orgs/${org.slug}/recurrences${existing ? `/${existing.id}` : ''}`,
      headers: { authorization: `Bearer ${token}` },
      payload: { ...validBody, [field]: value },
    })
    expect(response.statusCode).toBe(400)
    expect(response.json()).toEqual({
      statusCode: 400,
      message: 'Validation error',
      errors: [{ path: [field], message: expect.any(String) }],
    })
  }

  expect(await db.select().from(schema.recurrences)).toEqual(
    existing ? [existing] : [],
  )
  expect(await db.select().from(schema.transactions)).toEqual([])
})
