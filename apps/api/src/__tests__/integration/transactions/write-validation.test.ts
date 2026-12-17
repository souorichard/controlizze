import { eq } from 'drizzle-orm'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
import { createTestApp } from '../../helpers/app.ts'
import { cleanDatabase } from '../../helpers/db.ts'
import {
  makeCategory,
  makeOrganization,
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

async function setup(method: 'POST' | 'PUT') {
  const user = await makeUser()
  const org = await makeOrganization(user.id)
  const category = await makeCategory(user.id, org.id)
  const existing =
    method === 'PUT' ? await makeTransaction(user.id, org.id) : null
  const headers = { authorization: `Bearer ${app.jwt.sign({ sub: user.id })}` }
  const defaults = {
    title: 'Office costs',
    categoryId: category.id,
    type: 'expense',
    status: 'paid',
    amount: 50,
  }
  const send = (payload: object) =>
    app.inject({
      method,
      url: `/orgs/${org.slug}/transactions${existing ? `/${existing.id}` : ''}`,
      headers,
      payload: { ...defaults, ...payload },
    })
  return { existing, send }
}

it.each([
  'POST',
  'PUT',
] as const)('rejects invalid amounts and dates on %s without writing', async (method) => {
  const { existing, send } = await setup(method)

  for (const [field, values] of [
    [
      'amount',
      [
        undefined,
        null,
        true,
        false,
        [],
        [5],
        {},
        '',
        '  ',
        'R$ 10',
        'Infinity',
        -1,
        0,
        0.009,
        21_474_836.476,
        -21_474_836.486,
      ],
    ],
    [
      'transactionDate',
      [
        null,
        true,
        false,
        [],
        ['2026-06-23'],
        {},
        '',
        '  ',
        'not a date',
        '2026-02-29',
        '2026-04-31T09:00:00-03:00',
        8_640_000_000_000_001,
      ],
    ],
  ] as const) {
    for (const value of values) {
      const response = await send({ [field]: value })

      expect(response.statusCode, `${field}=${JSON.stringify(value)}`).toBe(400)
      expect(response.json()).toEqual({
        statusCode: 400,
        message: 'Validation error',
        errors: [{ path: [field], message: expect.any(String) }],
      })
    }
  }

  expect(await db.select().from(schema.transactions)).toEqual(
    existing ? [existing] : [],
  )
})

it.each([
  'POST',
  'PUT',
] as const)('preserves supported formats, rounding, positive bounds and date omission on %s', async (method) => {
  const { existing, send } = await setup(method)

  for (const { payload, cents, date } of [
    {
      payload: { amount: ' 1.236e0 ', transactionDate: '2024-02-29' },
      cents: 124,
      date: '2024-02-29T00:00:00.000Z',
    },
    {
      payload: {
        amount: 0.01,
        transactionDate: '2026-06-23T09:00:00-03:00',
      },
      cents: 1,
      date: '2026-06-23T12:00:00.000Z',
    },
    {
      payload: { amount: '21474836.474', transactionDate: 0 },
      cents: 2_147_483_647,
      date: '1970-01-01T00:00:00.000Z',
    },
    {
      payload: { amount: 10, transactionDate: 'Mon, 10 Jun 2024 12:00:00 GMT' },
      cents: 1000,
      date: '2024-06-10T12:00:00.000Z',
    },
    { payload: { amount: 12.5 }, cents: 1250, date: undefined },
  ]) {
    const before = Date.now()
    const response = await send(payload)
    const after = Date.now()
    expect(response.statusCode).toBe(method === 'POST' ? 201 : 204)

    const id = existing?.id ?? response.json().transactionId
    const [transaction] = await db
      .select()
      .from(schema.transactions)
      .where(eq(schema.transactions.id, id))

    expect(transaction.amount).toBe(cents)
    if (date) {
      expect(transaction.transactionDate.toISOString()).toBe(date)
    } else {
      expect(transaction.transactionDate.getTime()).toBeGreaterThanOrEqual(
        before,
      )
      expect(transaction.transactionDate.getTime()).toBeLessThanOrEqual(after)
    }
  }
})

it('documents accepted monetary and date input types for the financial write routes', async () => {
  const response = await app.inject({ url: '/docs/openapi.json' })
  expect(response.statusCode).toBe(200)
  const { paths } = response.json()

  for (const [path, method] of [
    ['/orgs/{slug}/transactions/', 'post'],
    ['/orgs/{slug}/transactions/{transactionId}/', 'put'],
    ['/orgs/{slug}/recurrences/', 'post'],
    ['/orgs/{slug}/recurrences/{recurrenceId}/', 'put'],
  ] as const) {
    const schema =
      paths[path][method].requestBody.content['application/json'].schema
    const numericOrString = expect.arrayContaining([
      expect.objectContaining({ type: 'number' }),
      expect.objectContaining({ type: 'string' }),
    ])
    expect(schema.properties.amount.anyOf).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: 'number', minimum: 0.01 }),
        expect.objectContaining({
          type: 'string',
          description: 'Numeric string representing an amount of at least 0.01',
        }),
      ]),
    )
    if (path.includes('/transactions/')) {
      expect(schema.properties.transactionDate.anyOf).toEqual(numericOrString)
      expect(schema.required).not.toContain('transactionDate')
    } else {
      expect(schema.properties.startDate).toMatchObject({ type: 'string' })
      expect(schema.properties.endDate).toMatchObject({ type: 'string' })
      expect(schema.required).toContain('startDate')
      expect(schema.required).not.toContain('endDate')
    }
  }
})
