import supertest from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
import { createTestApp } from '../../helpers/app.ts'
import { authenticate } from '../../helpers/auth.ts'
import { cleanDatabase } from '../../helpers/db.ts'
import {
  makeOrganization,
  makeTransaction,
  makeUser,
} from '../../helpers/factories.ts'

const reportDate = new Date('2026-07-15T15:00:00.000Z')

type Entry = Pick<
  typeof schema.transactions.$inferInsert,
  'amount' | 'type' | 'status'
> & { date: string }

describe('Monthly metrics equivalence', () => {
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

  it('preserves default ranges, month order and the 12-month maximum with no entries', async () => {
    const { metrics } = await setupOrganization()
    const [totals, balance, longestBalance] = await Promise.all([
      metrics('transactions-per-month'),
      metrics('monthly-balance'),
      metrics('monthly-balance?months=12'),
    ])
    const dates = [
      '2025-08',
      '2025-09',
      '2025-10',
      '2025-11',
      '2025-12',
      '2026-01',
      '2026-02',
      '2026-03',
      '2026-04',
      '2026-05',
      '2026-06',
      '2026-07',
    ].map((month) => `${month}-01T03:00:00.000Z`)

    expect(totals.status).toBe(200)
    expect(balance.status).toBe(200)
    expect(longestBalance.status).toBe(200)
    expect(totals.body).toEqual({
      transactions: dates.map((date) => ({ date, incomes: 0, expenses: 0 })),
    })
    expect(balance.body).toEqual({
      balances: dates.slice(6).map((date) => ({ date, amount: 0 })),
    })
    expect(longestBalance.body).toEqual({
      balances: dates.map((date) => ({ date, amount: 0 })),
    })
  })

  it.each([0, 13, 1.5])('rejects months=%s for both series', async (months) => {
    const { metrics } = await setupOrganization()
    const [totals, balance] = await Promise.all([
      metrics(`transactions-per-month?months=${months}`),
      metrics(`monthly-balance?months=${months}`),
    ])

    for (const response of [totals, balance]) {
      expect(response.status).toBe(400)
      expect(response.body).toMatchObject({ message: 'Validation error' })
    }
  })

  it('carries a nonzero opening balance when the entire requested window is empty', async () => {
    const { user, org, metrics } = await setupOrganization()
    await addEntries(user.id, org.id, [
      {
        date: '2026-06-01T02:59:59.999Z',
        type: 'INCOME',
        amount: 3456,
        status: 'PAID',
      },
    ])

    const response = await metrics('monthly-balance?months=2')

    expect(response.status).toBe(200)
    expect(response.body).toEqual({
      balances: [
        { date: '2026-06-01T03:00:00.000Z', amount: 34.56 },
        { date: '2026-07-01T03:00:00.000Z', amount: 34.56 },
      ],
    })
  })

  it.each([
    {
      metric: 'monthly-balance',
      before: {
        balances: [
          { date: '2026-06-01T03:00:00.000Z', amount: 150 },
          { date: '2026-07-01T03:00:00.000Z', amount: 150 },
        ],
      },
      after: {
        balances: [
          { date: '2026-06-01T03:00:00.000Z', amount: 200 },
          { date: '2026-07-01T03:00:00.000Z', amount: 200 },
        ],
      },
    },
    {
      metric: 'transactions-per-month',
      before: {
        transactions: [
          { date: '2026-06-01T03:00:00.000Z', incomes: 100, expenses: 0 },
          { date: '2026-07-01T03:00:00.000Z', incomes: 0, expenses: 0 },
        ],
      },
      after: {
        transactions: [
          { date: '2026-06-01T03:00:00.000Z', incomes: 200, expenses: 0 },
          { date: '2026-07-01T03:00:00.000Z', incomes: 0, expenses: 0 },
        ],
      },
    },
  ])('uses one metrics query and a consistent snapshot for $metric', async ({
    metric,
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
    ])
    const edited = await makeTransaction(user.id, org.id, {
      transactionDate: new Date('2026-06-01T02:59:59.999Z'),
      type: 'INCOME',
      amount: 5000,
    })

    const writer = await db.$client.connect()
    const query = db.$client.query.bind(db.$client)
    const readsTransactions = ({ text }: { text: string }) =>
      /from "transactions"/i.test(text)
    let committed: Promise<void> | undefined
    const queries = vi
      .spyOn(db.$client, 'query')
      .mockImplementation((config: { text: string }, params: unknown[]) => {
        if (!readsTransactions(config)) return query(config, params)
        if (committed) return committed.then(() => query(config, params))

        // Commit after the first metrics read and before any subsequent reads.
        const read = query(config, params)
        committed = Promise.resolve(read).then(async () => {
          await writer.query(
            'UPDATE transactions SET amount = $1, transaction_date = $2 WHERE id = $3',
            [10000, new Date('2026-06-01T03:00:00.000Z'), edited.id],
          )
        })
        return committed.then(() => read)
      })

    try {
      const response = await metrics(`${metric}?months=2`)

      expect(response.status).toBe(200)
      expect(response.body).toEqual(before)
      expect(queries).toHaveBeenCalledTimes(3)
      expect(
        queries.mock.calls.filter(([config]: [{ text: string }, unknown[]]) =>
          readsTransactions(config),
        ),
      ).toHaveLength(1)
    } finally {
      queries.mockRestore()
      writer.release()
    }

    const updated = await metrics(`${metric}?months=2`)

    expect(updated.status).toBe(200)
    expect(updated.body).toEqual(after)
  })

  it('carries the opening balance through empty months and includes pending and future entries through month end', async () => {
    const { user, org, metrics } = await setupOrganization()
    const other = await makeOrganization(user.id, { slug: 'other-org' })
    await addEntries(user.id, org.id, [
      {
        date: '2026-05-01T02:59:59.999Z',
        type: 'INCOME',
        amount: 12345,
        status: 'PAID',
      },
      {
        date: '2026-04-15T15:00:00.000Z',
        type: 'INCOME',
        amount: 90000,
        status: 'CANCELED',
      },
      {
        date: '2026-05-01T03:00:00.000Z',
        type: 'INCOME',
        amount: 10010,
        status: 'PAID',
      },
      {
        date: '2026-05-20T15:00:00.000Z',
        type: 'EXPENSE',
        amount: 2524,
        status: 'PENDING',
      },
      {
        date: '2026-06-15T15:00:00.000Z',
        type: 'EXPENSE',
        amount: 90000,
        status: 'CANCELED',
      },
      {
        date: '2026-07-01T03:00:00.000Z',
        type: 'EXPENSE',
        amount: 1001,
        status: 'PAID',
      },
      {
        date: '2026-08-01T02:59:59.999Z',
        type: 'INCOME',
        amount: 2345,
        status: 'PENDING',
      },
      {
        date: '2026-08-01T03:00:00.000Z',
        type: 'INCOME',
        amount: 90000,
        status: 'PENDING',
      },
    ])
    await addEntries(user.id, other.id, [
      {
        date: '2026-04-15T15:00:00.000Z',
        type: 'INCOME',
        amount: 90000,
        status: 'PAID',
      },
      {
        date: '2026-07-20T15:00:00.000Z',
        type: 'EXPENSE',
        amount: 90000,
        status: 'PENDING',
      },
    ])

    const [totals, balance, accumulatedBalance] = await Promise.all([
      metrics('transactions-per-month?months=3'),
      metrics('monthly-balance?months=3'),
      metrics('transactions-balance'),
    ])
    const expectedTotals = [
      { date: '2026-05-01T03:00:00.000Z', incomes: 100.1, expenses: 25.24 },
      { date: '2026-06-01T03:00:00.000Z', incomes: 0, expenses: 0 },
      { date: '2026-07-01T03:00:00.000Z', incomes: 23.45, expenses: 10.01 },
    ]

    expect(totals.status).toBe(200)
    expect(balance.status).toBe(200)
    expect(accumulatedBalance.status).toBe(200)
    expect(totals.body).toEqual({ transactions: expectedTotals })
    expect(balance.body).toEqual({
      balances: [
        { date: '2026-05-01T03:00:00.000Z', amount: 198.31 },
        { date: '2026-06-01T03:00:00.000Z', amount: 198.31 },
        { date: '2026-07-01T03:00:00.000Z', amount: 211.75 },
      ],
    })
    expect(accumulatedBalance.body.amount).toBe(
      balance.body.balances.at(-1).amount,
    )
  })

  it('carries the opening balance from a minimum integer expense across the series', async () => {
    const { user, org, metrics } = await setupOrganization()
    await addEntries(user.id, org.id, [
      {
        date: '2026-05-01T02:59:59.999Z',
        type: 'EXPENSE',
        amount: -2_147_483_648,
        status: 'PAID',
      },
      {
        date: '2026-06-15T15:00:00.000Z',
        type: 'EXPENSE',
        amount: 12_345,
        status: 'PAID',
      },
    ])

    const response = await metrics('monthly-balance?months=3')

    expect(response.status).toBe(200)
    expect(response.body).toEqual({
      balances: [
        { date: '2026-05-01T03:00:00.000Z', amount: 21_474_836.48 },
        { date: '2026-06-01T03:00:00.000Z', amount: 21_474_713.03 },
        { date: '2026-07-01T03:00:00.000Z', amount: 21_474_713.03 },
      ],
    })
  })

  it.each([
    'UTC',
    'America/Sao_Paulo',
    'Asia/Tokyo',
  ])('uses the same São Paulo window and groups when TZ=%s', async (timezone) => {
    vi.stubEnv('TZ', timezone)
    const { user, org, metrics } = await setupOrganization()
    await addEntries(user.id, org.id, [
      {
        date: '2026-06-30T23:59:00.000Z',
        type: 'INCOME',
        amount: 1000,
        status: 'PAID',
      },
      {
        date: '2026-07-01T00:30:00.000Z',
        type: 'INCOME',
        amount: 1234,
        status: 'PAID',
      },
      {
        date: '2026-07-01T03:00:00.000Z',
        type: 'EXPENSE',
        amount: 500,
        status: 'PAID',
      },
      {
        date: '2026-08-01T00:30:00.000Z',
        type: 'EXPENSE',
        amount: 700,
        status: 'PAID',
      },
    ])

    const [totals, balances, categories, amount] = await Promise.all([
      metrics('transactions-per-month?months=1'),
      metrics('monthly-balance?months=1'),
      metrics('top-expense-categories'),
      metrics('transactions-amount?type=EXPENSE'),
    ])

    expect(totals.status).toBe(200)
    expect(balances.status).toBe(200)
    expect(categories.status).toBe(200)
    expect(amount.status).toBe(200)
    const julyStart = '2026-07-01T03:00:00.000Z'
    expect(totals.body).toEqual({
      transactions: [{ date: julyStart, incomes: 0, expenses: 12 }],
    })
    expect(balances.body).toEqual({
      balances: [{ date: julyStart, amount: 10.34 }],
    })
    expect(categories.body.totalAmount).toBe(12)
    expect(amount.body).toEqual({ amount: 12, diffFromLastMonth: null })
  })

  it.each([
    {
      reference: '2026-07-01T02:59:59.999Z',
      start: '2026-06-01T03:00:00.000Z',
      incomes: 3,
      expenses: 2.5,
      monthlyBalance: 9.5,
      expenseVariation: 150,
      balanceVariation: 5.6,
    },
    {
      reference: '2026-07-01T03:00:00.000Z',
      start: '2026-07-01T03:00:00.000Z',
      incomes: 0,
      expenses: 4.5,
      monthlyBalance: 5,
      expenseVariation: 80,
      balanceVariation: -47.4,
    },
  ])('selects the reporting month at $reference in a UTC process', async ({
    reference,
    start,
    incomes,
    expenses,
    monthlyBalance,
    expenseVariation,
    balanceVariation,
  }) => {
    vi.stubEnv('TZ', 'UTC')
    vi.setSystemTime(new Date(reference))
    const { user, org, metrics } = await setupOrganization()
    await addEntries(user.id, org.id, [
      {
        date: '2026-05-15T15:00:00.000Z',
        type: 'INCOME',
        amount: 1000,
        status: 'PAID',
      },
      {
        date: '2026-06-01T02:59:59.999Z',
        type: 'EXPENSE',
        amount: 100,
        status: 'PAID',
      },
      {
        date: '2026-06-01T03:00:00.000Z',
        type: 'INCOME',
        amount: 300,
        status: 'PAID',
      },
      {
        date: '2026-07-01T02:59:59.999Z',
        type: 'EXPENSE',
        amount: 250,
        status: 'PENDING',
      },
      {
        date: '2026-07-01T03:00:00.000Z',
        type: 'EXPENSE',
        amount: 450,
        status: 'PAID',
      },
    ])

    const [totals, balances, categories, amount, accumulatedBalance] =
      await Promise.all([
        metrics('transactions-per-month?months=1'),
        metrics('monthly-balance?months=1'),
        metrics('top-expense-categories'),
        metrics('transactions-amount?type=EXPENSE'),
        metrics('transactions-balance'),
      ])

    for (const response of [
      totals,
      balances,
      categories,
      amount,
      accumulatedBalance,
    ]) {
      expect(response.status).toBe(200)
    }
    expect(totals.body).toEqual({
      transactions: [{ date: start, incomes, expenses }],
    })
    expect(balances.body).toEqual({
      balances: [{ date: start, amount: monthlyBalance }],
    })
    expect(categories.body.totalAmount).toBe(expenses)
    expect(amount.body).toEqual({
      amount: expenses,
      diffFromLastMonth: expenseVariation,
    })
    expect(accumulatedBalance.body).toEqual({
      amount: monthlyBalance,
      diffFromLastMonth: balanceVariation,
    })
  })

  it('uses each month offset during the 2018 daylight saving transition', async () => {
    vi.stubEnv('TZ', 'UTC')
    vi.setSystemTime(new Date('2018-12-15T15:00:00.000Z'))
    const { user, org, metrics } = await setupOrganization()
    await addEntries(user.id, org.id, [
      {
        date: '2018-11-01T02:59:59.999Z',
        type: 'INCOME',
        amount: 2000,
        status: 'PAID',
      },
      {
        date: '2018-12-01T01:59:59.999Z',
        type: 'EXPENSE',
        amount: 701,
        status: 'PAID',
      },
      {
        date: '2018-12-01T02:00:00.000Z',
        type: 'INCOME',
        amount: 1420,
        status: 'PAID',
      },
      {
        date: '2019-01-01T02:00:00.000Z',
        type: 'EXPENSE',
        amount: 9000,
        status: 'PAID',
      },
    ])
    const [totals, balances] = await Promise.all([
      metrics('transactions-per-month?months=2'),
      metrics('monthly-balance?months=2'),
    ])

    expect(totals.status).toBe(200)
    expect(balances.status).toBe(200)
    expect(totals.body).toEqual({
      transactions: [
        { date: '2018-11-01T03:00:00.000Z', incomes: 0, expenses: 7.01 },
        { date: '2018-12-01T02:00:00.000Z', incomes: 14.2, expenses: 0 },
      ],
    })
    expect(balances.body).toEqual({
      balances: [
        { date: '2018-11-01T03:00:00.000Z', amount: 12.99 },
        { date: '2018-12-01T02:00:00.000Z', amount: 27.19 },
      ],
    })
  })
})
