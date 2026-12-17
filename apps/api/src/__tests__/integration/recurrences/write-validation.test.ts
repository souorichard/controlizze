import { eq } from 'drizzle-orm'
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
] as const)('rejects invalid amounts, titles and civil dates on %s without writing', async (method) => {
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
    ['amount', null],
    ['amount', true],
    ['amount', false],
    ['amount', [25]],
    ['amount', []],
    ['amount', {}],
    ['amount', ''],
    ['amount', '  '],
    ['amount', 'Infinity'],
    ['amount', -1],
    ['amount', 0],
    ['amount', '0.009'],
    ['amount', '21474836.476'],
    ['title', ''],
    ['title', ' \t '],
    ['startDate', '2026-02-31'],
    ['startDate', '2026-02-31T09:00:00-03:00'],
    ['startDate', '2026-06-30T24:00:00'],
    ['startDate', 0],
    ['startDate', null],
    ['startDate', false],
    ['startDate', ['2026-06-30']],
    ['startDate', {}],
    ['startDate', ''],
    ['startDate', '  '],
    ['endDate', '2026-07-32'],
    ['endDate', startDate],
    ['endDate', null],
    ['endDate', ''],
    ['endDate', '  '],
    ['endDate', true],
    ['endDate', ['2026-07-01']],
    ['endDate', {}],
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

it.each([
  'POST',
  'PUT',
] as const)('preserves recurrence amounts, date formats and optional end dates on %s', async (method) => {
  const user = await makeUser()
  const org = await makeOrganization(user.id)
  const category = await makeCategory(user.id, org.id)
  const existing =
    method === 'PUT'
      ? await makeRecurrence(user.id, org.id, category.id, {
          endDate: new Date('2027-07-01T03:00:00Z'),
        })
      : null
  const token = app.jwt.sign({ sub: user.id })
  const defaults = {
    title: 'Office costs',
    categoryId: category.id,
    type: 'expense',
    status: 'paused',
    frequency: 'monthly',
    interval: 1,
    startDate: '2026-06-30T09:00:00',
  }

  for (const { payload, cents, endDate } of [
    { payload: { amount: ' 1e-2 ' }, cents: 1, endDate: null },
    {
      payload: { amount: 10.236, endDate: '2026-07-31' },
      cents: 1024,
      endDate: '2026-07-31T03:00:00.000Z',
    },
    {
      payload: { amount: '21474836.474' },
      cents: 2_147_483_647,
      endDate: null,
    },
  ]) {
    const response = await app.inject({
      method,
      url: `/orgs/${org.slug}/recurrences${existing ? `/${existing.id}` : ''}`,
      headers: { authorization: `Bearer ${token}` },
      payload: { ...defaults, ...payload },
    })
    expect(response.statusCode).toBe(method === 'POST' ? 201 : 204)

    const id = existing?.id ?? response.json().recurrenceId
    const [recurrence] = await db
      .select()
      .from(schema.recurrences)
      .where(eq(schema.recurrences.id, id))
    expect(recurrence.amount).toBe(cents)
    expect(recurrence.startDate.toISOString()).toBe('2026-06-30T12:00:00.000Z')
    expect(recurrence.endDate?.toISOString() ?? null).toBe(endDate)
  }
  expect(await db.select().from(schema.transactions)).toEqual([])
})
