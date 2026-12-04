import { beforeEach, expect, test, vi } from 'vitest'
import {
  getTransactionsAmountMetricsAction,
  getTransactionsPerMonthMetricsAction,
} from '../actions'
import { OverviewGrid } from './overview-grid'

const { get, useQueries } = vi.hoisted(() => ({
  get: vi.fn(),
  useQueries: vi.fn(
    ({
      queries,
    }: {
      queries: {
        queryKey: readonly string[]
        queryFn: () => Promise<unknown>
      }[]
    }) => queries.map(() => ({})),
  ),
}))

vi.mock('@tanstack/react-query', () => ({ useQueries }))
vi.mock('@/hooks/use-org', () => ({ useOrg: () => 'workshop' }))
vi.mock('@/http/api-client', () => ({ api: { get } }))
vi.mock('@/utils/auth', () => ({ getCurrentOrg: async () => '[slug]' }))

beforeEach(() => {
  vi.clearAllMocks()
  get.mockReturnValue({
    json: async () => ({
      amount: 0,
      diffFromLastMonth: null,
      count: 0,
      transactions: [],
      categories: [],
      totalAmount: 0,
      balances: [],
    }),
  })
})

test('requests every metric for the organization used in its query key', async () => {
  OverviewGrid()
  const [{ queries }] = useQueries.mock.calls[0]

  expect(queries.map(({ queryKey }) => queryKey)).toEqual(
    [
      'incomes',
      'expenses',
      'pending-transactions',
      'balance',
      'transactions-per-month',
      'top-expense-categories',
      'monthly-balance',
      'recent-transactions',
    ].map((metric) => ['metrics', 'workshop', metric]),
  )

  await Promise.all(queries.map(({ queryFn }) => queryFn()))

  expect(get.mock.calls.map(([path]) => path)).toEqual([
    '/orgs/workshop/metrics/transactions-amount',
    '/orgs/workshop/metrics/transactions-amount',
    '/orgs/workshop/metrics/pending-transactions',
    '/orgs/workshop/metrics/transactions-balance',
    'orgs/workshop/metrics/transactions-per-month',
    '/orgs/workshop/metrics/top-expense-categories',
    'orgs/workshop/metrics/monthly-balance',
    'orgs/workshop/metrics/recent-transactions',
  ])
  expect(get.mock.calls[0][1].searchParams).toStrictEqual({
    type: 'income',
    accumulated: undefined,
  })
  expect(get.mock.calls[1][1].searchParams).toStrictEqual({
    type: 'expense',
    accumulated: undefined,
  })
  expect(get.mock.calls[4][1].searchParams).toStrictEqual({ months: undefined })
})

test('forwards optional metric parameters when supplied', async () => {
  await getTransactionsAmountMetricsAction('workshop', {
    type: 'income',
    accumulated: false,
  })
  await getTransactionsPerMonthMetricsAction('workshop', { months: '3' })

  expect(get).toHaveBeenNthCalledWith(
    1,
    '/orgs/workshop/metrics/transactions-amount',
    expect.objectContaining({
      searchParams: { type: 'income', accumulated: false },
    }),
  )
  expect(get).toHaveBeenNthCalledWith(
    2,
    'orgs/workshop/metrics/transactions-per-month',
    expect.objectContaining({ searchParams: { months: '3' } }),
  )
})
