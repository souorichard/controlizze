import supertest from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
import { createTestApp } from '../../helpers/app.ts'
import { authenticate } from '../../helpers/auth.ts'
import { cleanDatabase } from '../../helpers/db.ts'
import {
  makeCategory,
  makeMember,
  makeOrganization,
  makeTransaction,
  makeUser,
} from '../../helpers/factories.ts'

const reportDate = new Date('2026-07-15T15:00:00.000Z')

type Entry = Pick<
  typeof schema.transactions.$inferInsert,
  'amount' | 'type' | 'status'
> & { date: string }

describe('Financial metrics equivalence', () => {
  let app: Awaited<ReturnType<typeof createTestApp>>

  beforeEach(async () => {
    vi.stubEnv('TZ', 'America/Sao_Paulo')
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(reportDate)
    app = await createTestApp()
    await cleanDatabase()
  })

  afterEach(async () => {
    try {
      await app.close()
    } finally {
      vi.useRealTimers()
      vi.unstubAllEnvs()
    }
  })

  async function setupOrganization() {
    const user = await makeUser()
    const org = await makeOrganization(user.id)
    const token = await authenticate(app)

    return {
      user,
      org,
      metrics: (metric: string) =>
        supertest(app.server)
          .get(`/orgs/${org.slug}/metrics/${metric}`)
          .set('Authorization', `Bearer ${token}`),
    }
  }

  async function addEntries(userId: string, orgId: string, entries: Entry[]) {
    await db.insert(schema.transactions).values(
      entries.map(({ date, ...entry }) => ({
        ...entry,
        title: 'Metric fixture',
        transactionDate: new Date(date),
        ownerId: userId,
        orgId,
      })),
    )
  }

  it('limits accumulated totals to the current month and keeps the previous baseline', async () => {
    const { user, org, metrics } = await setupOrganization()
    const other = await makeOrganization(user.id, { slug: 'other-org' })
    await addEntries(user.id, org.id, [
      {
        date: '2026-05-12T15:00:00.000Z',
        type: 'INCOME',
        amount: 2000,
        status: 'PAID',
      },
      {
        date: '2026-06-12T15:00:00.000Z',
        type: 'INCOME',
        amount: 10000,
        status: 'PENDING',
      },
      {
        date: '2026-06-12T15:00:00.000Z',
        type: 'EXPENSE',
        amount: 3000,
        status: 'PAID',
      },
      {
        date: '2026-07-12T15:00:00.000Z',
        type: 'INCOME',
        amount: 15024,
        status: 'PAID',
      },
      {
        date: '2026-07-12T15:00:00.000Z',
        type: 'EXPENSE',
        amount: 505,
        status: 'PENDING',
      },
      {
        date: '2026-07-12T15:00:00.000Z',
        type: 'INCOME',
        amount: 90000,
        status: 'CANCELED',
      },
      {
        date: '2026-08-12T15:00:00.000Z',
        type: 'INCOME',
        amount: 3000,
        status: 'PENDING',
      },
      {
        date: '2026-08-12T15:00:00.000Z',
        type: 'EXPENSE',
        amount: 2000,
        status: 'PENDING',
      },
    ])
    await addEntries(user.id, other.id, [
      {
        date: '2026-06-12T15:00:00.000Z',
        type: 'EXPENSE',
        amount: 50000,
        status: 'PAID',
      },
      {
        date: '2026-07-12T15:00:00.000Z',
        type: 'INCOME',
        amount: 90000,
        status: 'PAID',
      },
    ])

    const [
      income,
      expense,
      accumulatedIncome,
      accumulatedExpense,
      accumulatedBalance,
      monthlyBalance,
    ] = await Promise.all([
      metrics('transactions-amount?type=INCOME'),
      metrics('transactions-amount?type=EXPENSE&accumulated=false'),
      metrics('transactions-amount?type=INCOME&accumulated=true'),
      metrics('transactions-amount?type=EXPENSE&accumulated=true'),
      metrics('transactions-balance'),
      metrics('monthly-balance?months=1'),
    ])

    for (const response of [
      income,
      expense,
      accumulatedIncome,
      accumulatedExpense,
      accumulatedBalance,
      monthlyBalance,
    ]) {
      expect(response.status).toBe(200)
    }
    expect(income.body).toEqual({ amount: 150.24, diffFromLastMonth: 50.2 })
    expect(expense.body).toEqual({ amount: 5.05, diffFromLastMonth: -83.2 })
    expect(accumulatedIncome.body).toEqual({
      amount: 270.24,
      diffFromLastMonth: 125.2,
    })
    expect(accumulatedExpense.body).toEqual({
      amount: 35.05,
      diffFromLastMonth: 16.8,
    })
    expect(accumulatedBalance.body).toEqual({
      amount: 235.19,
      diffFromLastMonth: 161.3,
    })
    expect(monthlyBalance.body).toEqual({
      balances: [{ date: '2026-07-01T03:00:00.000Z', amount: 235.19 }],
    })
  })

  it.each([
    {
      metric: 'transactions-amount?type=INCOME',
      updatedType: 'INCOME',
      before: { amount: 200, diffFromLastMonth: 33.3 },
      after: { amount: 280, diffFromLastMonth: 180 },
    },
    {
      metric: 'transactions-amount?type=INCOME&accumulated=true',
      updatedType: 'INCOME',
      before: { amount: 350, diffFromLastMonth: 133.3 },
      after: { amount: 380, diffFromLastMonth: 280 },
    },
    {
      metric: 'transactions-balance',
      updatedType: 'EXPENSE',
      before: { amount: 350, diffFromLastMonth: 133.3 },
      after: { amount: 220, diffFromLastMonth: 120 },
    },
  ])('uses one metrics query and a consistent snapshot for $metric', async ({
    metric,
    updatedType,
    before,
    after,
  }) => {
    const { user, org, metrics } = await setupOrganization()
    await addEntries(user.id, org.id, [
      {
        date: '2026-06-12T15:00:00.000Z',
        type: 'INCOME',
        amount: 10000,
        status: 'PAID',
      },
      {
        date: '2026-07-12T15:00:00.000Z',
        type: 'INCOME',
        amount: 20000,
        status: 'PAID',
      },
    ])
    const edited = await makeTransaction(user.id, org.id, {
      transactionDate: new Date('2026-06-15T15:00:00.000Z'),
      type: 'INCOME',
      amount: 5000,
    })

    const writer = await db.$client.connect()
    const query = db.$client.query.bind(db.$client)
    let committed: Promise<void> | undefined
    const queries = vi
      .spyOn(db.$client, 'query')
      .mockImplementation((config: { text: string }, params: unknown[]) => {
        if (!config.text.includes('from "transactions"')) {
          return query(config, params)
        }
        if (committed) return committed.then(() => query(config, params))

        // Commit after the first metrics read and before any subsequent reads.
        const read = query(config, params)
        committed = Promise.resolve(read).then(async () => {
          await writer.query(
            'UPDATE transactions SET type = $1, amount = $2, transaction_date = $3 WHERE id = $4',
            [
              updatedType,
              8000,
              new Date('2026-07-15T15:00:00.000Z'),
              edited.id,
            ],
          )
        })
        return committed.then(() => read)
      })

    try {
      const response = await metrics(metric)

      expect(response.status).toBe(200)
      expect(response.body).toEqual(before)
      expect(queries).toHaveBeenCalledTimes(3)
      expect(
        queries.mock.calls.filter(([config]: [{ text: string }, unknown[]]) =>
          config.text.includes('from "transactions"'),
        ),
      ).toHaveLength(1)
    } finally {
      queries.mockRestore()
      writer.release()
    }

    const updated = await metrics(metric)

    expect(updated.status).toBe(200)
    expect(updated.body).toEqual(after)
  })

  it('aggregates cents above the database column limit and preserves a one-cent monthly balance change', async () => {
    const { user, org, metrics } = await setupOrganization()
    const maxAmount = 2_147_483_647
    await addEntries(
      user.id,
      org.id,
      ['2026-06-12T15:00:00.000Z', '2026-07-12T15:00:00.000Z'].flatMap(
        (date): Entry[] => [
          { date, type: 'INCOME', amount: maxAmount, status: 'PAID' },
          { date, type: 'EXPENSE', amount: maxAmount - 1, status: 'PAID' },
        ],
      ),
    )

    const [amount, balance] = await Promise.all([
      metrics('transactions-amount?type=INCOME&accumulated=true'),
      metrics('transactions-balance'),
    ])

    expect(amount.status).toBe(200)
    expect(amount.body).toEqual({
      amount: 42_949_672.94,
      diffFromLastMonth: 100,
    })
    expect(balance.status).toBe(200)
    expect(balance.body).toEqual({ amount: 0.02, diffFromLastMonth: 100 })
  })

  it('returns zero when monthly amounts and balances are unchanged from a positive baseline', async () => {
    const { user, org, metrics } = await setupOrganization()
    await addEntries(user.id, org.id, [
      {
        date: '2026-06-12T15:00:00.000Z',
        type: 'INCOME',
        amount: 10000,
        status: 'PAID',
      },
      {
        date: '2026-07-12T15:00:00.000Z',
        type: 'INCOME',
        amount: 10000,
        status: 'PAID',
      },
      {
        date: '2026-07-12T15:00:00.000Z',
        type: 'EXPENSE',
        amount: 10000,
        status: 'PAID',
      },
    ])
    const [amount, balance] = await Promise.all([
      metrics('transactions-amount?type=INCOME'),
      metrics('transactions-balance'),
    ])

    expect(amount.status).toBe(200)
    expect(balance.status).toBe(200)
    expect(amount.body).toEqual({ amount: 100, diffFromLastMonth: 0 })
    expect(balance.body).toEqual({ amount: 100, diffFromLastMonth: 0 })
  })

  it('compares a negative opening balance using its absolute value and skips a negative amount baseline', async () => {
    const { user, org, metrics } = await setupOrganization()
    await addEntries(user.id, org.id, [
      {
        date: '2026-06-12T15:00:00.000Z',
        type: 'EXPENSE',
        amount: 18000,
        status: 'PAID',
      },
      {
        date: '2026-06-12T15:00:00.000Z',
        type: 'INCOME',
        amount: -2000,
        status: 'PAID',
      },
      {
        date: '2026-07-12T15:00:00.000Z',
        type: 'INCOME',
        amount: 5000,
        status: 'PENDING',
      },
    ])
    const [amount, balance] = await Promise.all([
      metrics('transactions-amount?type=INCOME'),
      metrics('transactions-balance'),
    ])

    expect(amount.status).toBe(200)
    expect(balance.status).toBe(200)
    expect(amount.body).toEqual({ amount: 50, diffFromLastMonth: null })
    expect(balance.body).toEqual({ amount: -150, diffFromLastMonth: 25 })
  })

  it('distinguishes an empty comparison period from a zero current amount', async () => {
    const { user, org, metrics } = await setupOrganization()
    const [emptyAmount, emptyBalance] = await Promise.all([
      metrics('transactions-amount?type=INCOME'),
      metrics('transactions-balance'),
    ])
    await addEntries(user.id, org.id, [
      {
        date: '2026-06-12T15:00:00.000Z',
        type: 'INCOME',
        amount: 1000,
        status: 'PAID',
      },
      {
        date: '2026-06-12T15:00:00.000Z',
        type: 'EXPENSE',
        amount: 1000,
        status: 'PAID',
      },
      {
        date: '2026-07-12T15:00:00.000Z',
        type: 'EXPENSE',
        amount: 123,
        status: 'PAID',
      },
    ])
    const [zeroAmount, zeroOpeningBalance] = await Promise.all([
      metrics('transactions-amount?type=INCOME'),
      metrics('transactions-balance'),
    ])

    for (const response of [
      emptyAmount,
      emptyBalance,
      zeroAmount,
      zeroOpeningBalance,
    ]) {
      expect(response.status).toBe(200)
    }
    expect(emptyAmount.body).toEqual({ amount: 0, diffFromLastMonth: null })
    expect(emptyBalance.body).toEqual({ amount: 0, diffFromLastMonth: null })
    expect(zeroAmount.body).toEqual({ amount: 0, diffFromLastMonth: -100 })
    expect(zeroOpeningBalance.body).toEqual({
      amount: -1.23,
      diffFromLastMonth: null,
    })
  })

  it('sums paid and pending uncategorized expenses and isolates category totals by organization', async () => {
    const { user, org, metrics } = await setupOrganization()
    const other = await makeOrganization(user.id, { slug: 'other-org' })
    const category = await makeCategory(user.id, org.id, {
      name: 'Supplies',
      color: '#123456',
    })
    const otherCategory = await makeCategory(user.id, other.id, {
      name: 'Supplies',
      color: '#654321',
    })

    await addEntries(user.id, org.id, [
      {
        date: '2026-07-12T15:00:00.000Z',
        type: 'EXPENSE',
        amount: 123,
        status: 'PAID',
      },
      {
        date: '2026-07-12T15:00:00.000Z',
        type: 'EXPENSE',
        amount: 234,
        status: 'PENDING',
      },
      {
        date: '2026-07-12T15:00:00.000Z',
        type: 'EXPENSE',
        amount: 90000,
        status: 'CANCELED',
      },
      {
        date: '2026-07-12T15:00:00.000Z',
        type: 'INCOME',
        amount: 90000,
        status: 'PAID',
      },
    ])
    await makeTransaction(user.id, org.id, {
      categoryId: category.id,
      amount: 119,
    })
    await makeTransaction(user.id, other.id, {
      categoryId: otherCategory.id,
      amount: 9999,
    })
    const response = await metrics('top-expense-categories')

    expect(response.status).toBe(200)
    expect(response.body).toEqual({
      totalAmount: 4.76,
      categories: [
        {
          category: 'Uncategorized',
          color: '#6b7280',
          amount: 3.57,
          percentage: 75,
        },
        {
          category: 'Supplies',
          color: '#123456',
          amount: 1.19,
          percentage: 25,
        },
      ],
    })
  })

  it.each([
    'transactions-per-month',
    'monthly-balance',
    'top-expense-categories',
    'transactions-amount?type=EXPENSE',
    'transactions-balance',
    'pending-transactions',
    'recent-transactions',
  ])('requires authentication and organization membership for %s', async (metric) => {
    const owner = await makeUser()
    const org = await makeOrganization(owner.id)
    const otherUser = await makeUser({ email: 'member@example.com' })
    const token = await authenticate(app, otherUser.email)
    const client = supertest(app.server)
    const path = `/orgs/${org.slug}/metrics/${metric}`

    const unauthenticated = await client.get(path)
    const forbidden = await client
      .get(path)
      .set('Authorization', `Bearer ${token}`)
    await makeMember(otherUser.id, org.id)
    const allowed = await client
      .get(path)
      .set('Authorization', `Bearer ${token}`)

    expect(unauthenticated.status).toBe(401)
    expect(forbidden.status).toBe(403)
    expect(forbidden.body).toEqual({
      message: 'You are not a member of this organization',
    })
    expect(allowed.status).toBe(200)
  })

  it('enforces local email verification for a signed-in member after the grace period', async () => {
    const user = await makeUser({
      emailVerifiedAt: null,
      createdAt: new Date('2026-07-01T15:00:00.000Z'),
    })
    const org = await makeOrganization(user.id)
    const token = app.jwt.sign({ sub: user.id })

    const response = await supertest(app.server)
      .get(`/orgs/${org.slug}/metrics/pending-transactions`)
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(403)
    expect(response.body).toEqual({ message: 'Email verification required' })
  })
})
