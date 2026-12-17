import { randomUUID } from 'node:crypto'
import { eq, sql } from 'drizzle-orm'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
import { createTestApp } from '../../helpers/app.ts'
import { cleanDatabase } from '../../helpers/db.ts'
import {
  makeCategory,
  makeMember,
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

function changeStatus(
  slug: string,
  id: string,
  payload: object,
  token?: string,
) {
  return app.inject({
    method: 'PATCH',
    url: `/orgs/${slug}/transactions/${id}/status`,
    headers: token ? { authorization: `Bearer ${token}` } : {},
    payload,
  })
}

async function readTransaction(id: string) {
  const [transaction] = await db
    .select()
    .from(schema.transactions)
    .where(eq(schema.transactions.id, id))
  return transaction
}

async function setupOrganization() {
  const owner = await makeUser()
  const org = await makeOrganization(owner.id)
  const category = await makeCategory(owner.id, org.id)
  const token = app.jwt.sign({ sub: owner.id })
  return { owner, org, category, token }
}

it('changes only the status of a transaction with a category and a recurrence', async () => {
  const { owner, org, category, token } = await setupOrganization()
  const recurrence = await makeRecurrence(owner.id, org.id, category.id)
  const transaction = await makeTransaction(owner.id, org.id, {
    amount: 25749,
    categoryId: category.id,
    recurrenceId: recurrence.id,
    description: 'Monthly supplier payment',
    status: 'pending',
    transactionDate: new Date('2026-07-15T15:30:00.000Z'),
  })

  for (const status of ['paid', 'canceled', 'pending'] as const) {
    const response = await changeStatus(
      org.slug,
      transaction.id,
      { status },
      token,
    )
    expect(response.statusCode).toBe(204)
    expect(response.body).toBe('')
    expect(await readTransaction(transaction.id)).toEqual({
      ...transaction,
      status,
    })
  }
})

it('preserves a legacy transaction without a category or a recurrence in its organization', async () => {
  const { owner, org, token } = await setupOrganization()
  const otherOrg = await makeOrganization(owner.id, { slug: 'other-org' })
  const otherCategory = await makeCategory(owner.id, otherOrg.id)
  const recurrence = await makeRecurrence(
    owner.id,
    otherOrg.id,
    otherCategory.id,
  )
  const transaction = await makeTransaction(owner.id, org.id, {
    categoryId: null,
    recurrenceId: recurrence.id,
    description: null,
  })

  const response = await changeStatus(
    org.slug,
    transaction.id,
    { status: 'canceled' },
    token,
  )

  expect(response.statusCode).toBe(204)
  expect(await readTransaction(transaction.id)).toEqual({
    ...transaction,
    status: 'canceled',
  })
})

it.each([
  0, -100,
])('updates status without revalidating the legacy amount %i', async (amount) => {
  const { owner, org, category, token } = await setupOrganization()
  const transaction = await makeTransaction(owner.id, org.id, {
    amount,
    categoryId: category.id,
    status: 'pending',
  })

  const response = await changeStatus(
    org.slug,
    transaction.id,
    { status: 'paid' },
    token,
  )

  expect(response.statusCode).toBe(204)
  expect(await readTransaction(transaction.id)).toEqual({
    ...transaction,
    status: 'paid',
  })
})

it('returns 204 without rewriting the row when the status is unchanged', async () => {
  const { owner, org, token } = await setupOrganization()
  const transaction = await makeTransaction(owner.id, org.id)
  async function readVersion() {
    const [row] = await db
      .select({ version: sql<string>`xmin::text` })
      .from(schema.transactions)
      .where(eq(schema.transactions.id, transaction.id))
    return row.version
  }

  const version = await readVersion()
  const response = await changeStatus(
    org.slug,
    transaction.id,
    { status: transaction.status },
    token,
  )

  expect(response.statusCode).toBe(204)
  expect(await readVersion()).toBe(version)
  expect(await readTransaction(transaction.id)).toEqual(transaction)
})

it('distinguishes authentication failures, forbidden access and missing or foreign transactions', async () => {
  const { owner, org, token } = await setupOrganization()
  const member = await makeUser({ email: 'member@example.test' })
  await makeMember(member.id, org.id)
  const memberToken = app.jwt.sign({ sub: member.id })
  const otherOrg = await makeOrganization(member.id, { slug: 'other-org' })
  const transaction = await makeTransaction(owner.id, org.id)
  const foreign = await makeTransaction(member.id, otherOrg.id)
  const unverified = await makeUser({
    email: 'unverified@example.test',
    emailVerifiedAt: null,
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
  })
  await makeMember(unverified.id, org.id, 'admin')

  for (const [slug, id, accessToken, statusCode] of [
    [org.slug, transaction.id, undefined, 401],
    [org.slug, transaction.id, 'invalid-token', 401],
    [org.slug, transaction.id, memberToken, 403],
    [org.slug, transaction.id, app.jwt.sign({ sub: unverified.id }), 403],
    [otherOrg.slug, foreign.id, token, 403],
    [org.slug, foreign.id, token, 404],
    [org.slug, randomUUID(), token, 404],
  ] as const) {
    const response = await changeStatus(
      slug,
      id,
      { status: transaction.status },
      accessToken,
    )
    expect(response.statusCode).toBe(statusCode)
  }
  expect(await readTransaction(transaction.id)).toEqual(transaction)
  expect(await readTransaction(foreign.id)).toEqual(foreign)
})

it('allows members to update their own transactions and administrators to update other transactions', async () => {
  const { owner, org } = await setupOrganization()
  const member = await makeUser({ email: 'member@example.test' })
  const admin = await makeUser({ email: 'admin@example.test' })
  await makeMember(member.id, org.id)
  await makeMember(admin.id, org.id, 'admin')

  for (const [actor, transactionOwner] of [
    [member, member],
    [admin, owner],
  ]) {
    const transaction = await makeTransaction(transactionOwner.id, org.id)
    const response = await changeStatus(
      org.slug,
      transaction.id,
      { status: 'pending' },
      app.jwt.sign({ sub: actor.id }),
    )
    expect(response.statusCode).toBe(204)
    expect(await readTransaction(transaction.id)).toEqual({
      ...transaction,
      status: 'pending',
    })
  }
})

it('rejects an invalid UUID, absent or invalid status, and unexpected fields', async () => {
  const { owner, org, token } = await setupOrganization()
  const transaction = await makeTransaction(owner.id, org.id)

  for (const [id, payload] of [
    ['invalid-id', { status: 'paid' }],
    [transaction.id, {}],
    [transaction.id, { status: null }],
    [transaction.id, { status: 'PAID' }],
    [transaction.id, { status: 'pending', categoryId: null }],
  ] as const) {
    const response = await changeStatus(org.slug, id, payload, token)
    expect(response.statusCode).toBe(400)
    expect(response.json()).toMatchObject({
      statusCode: 400,
      message: 'Validation error',
    })
  }
  expect(await readTransaction(transaction.id)).toEqual(transaction)
})

it('waits for a concurrent PUT and preserves its changes to the transaction details', async () => {
  const { owner, org, category, token } = await setupOrganization()
  const transaction = await makeTransaction(owner.id, org.id)
  const putWritten = Promise.withResolvers<number>()
  const commitPut = Promise.withResolvers<void>()
  const transact = db.transaction.bind(db)
  const spy = vi
    .spyOn(db, 'transaction')
    .mockImplementationOnce((run, config) =>
      transact(async (tx) => {
        const {
          rows: [session],
        } = await tx.execute<{ pid: number }>(
          sql`select pg_backend_pid() as pid`,
        )
        const result = await run(tx)
        putWritten.resolve(session.pid)
        await commitPut.promise
        return result
      }, config),
    )
  const transactionDate = new Date('2026-07-18T15:30:00.000Z')
  const put = app.inject({
    method: 'PUT',
    url: `/orgs/${org.slug}/transactions/${transaction.id}`,
    headers: { authorization: `Bearer ${token}` },
    payload: {
      title: 'Updated supplier payment',
      type: 'expense',
      amount: 23.45,
      status: 'pending',
      categoryId: category.id,
      transactionDate: transactionDate.toISOString(),
    },
  })
  const patch = Promise.race([
    putWritten.promise,
    put.then(({ statusCode }) => {
      throw new Error(`PUT finished before the row was held: ${statusCode}`)
    }),
  ]).then((pid) => ({
    pid,
    response: changeStatus(org.slug, transaction.id, { status: 'paid' }, token),
  }))

  try {
    const { pid } = await patch
    await expect
      .poll(async () => {
        const {
          rows: [activity],
        } = await db.execute<{ blocked: boolean }>(sql`
        select exists(
          select 1 from pg_stat_activity where ${pid} = any(pg_blocking_pids(pid))
        ) as blocked
      `)
        return activity.blocked
      })
      .toBe(true)
  } finally {
    commitPut.resolve()
    try {
      expect((await put).statusCode).toBe(204)
      expect((await (await patch).response).statusCode).toBe(204)
    } finally {
      spy.mockRestore()
    }
  }

  expect(await readTransaction(transaction.id)).toEqual({
    ...transaction,
    title: 'Updated supplier payment',
    categoryId: category.id,
    amount: 2345,
    status: 'paid',
    transactionDate,
  })
})

it('publishes the strict status operation in the generated OpenAPI document', async () => {
  const response = await app.inject({ url: '/docs/openapi.json' })
  expect(response.statusCode).toBe(200)
  expect(response.json()).toMatchObject({
    paths: {
      '/orgs/{slug}/transactions/{transactionId}/status/': {
        patch: {
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  additionalProperties: false,
                  required: ['status'],
                  properties: {
                    status: { enum: ['pending', 'paid', 'canceled'] },
                  },
                },
              },
            },
          },
          responses: { '204': { description: expect.any(String) } },
        },
      },
    },
  })
})
