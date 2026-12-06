import { isValidElement } from 'react'
import { beforeEach, expect, test, vi } from 'vitest'
import { OverviewGrid } from './overview-grid'

const { get, useOrg, useQueries } = vi.hoisted(() => ({
  get: vi.fn(),
  useOrg: vi.fn(),
  useQueries: vi.fn(
    ({
      queries,
    }: {
      queries: {
        queryKey: readonly string[]
        queryFn: (context: { signal: AbortSignal }) => Promise<unknown>
      }[]
    }) => queries.map(() => ({})),
  ),
}))

vi.mock('@tanstack/react-query', () => ({ useQueries }))
vi.mock('@/hooks/use-org', () => ({ useOrg }))
vi.mock('ky', () => ({ default: { get } }))

beforeEach(() => {
  useQueries.mockClear()
  useOrg.mockReturnValue('workshop')
  get.mockReset()
})

test('uses the organization in all eight query keys and GET URLs and forwards cancellation', async () => {
  OverviewGrid()
  useOrg.mockReturnValue('studio')
  OverviewGrid()
  const [{ queries }] = useQueries.mock.calls[1]

  const requests = [
    ['incomes', 'transactions-amount', { type: 'income' }],
    ['expenses', 'transactions-amount', { type: 'expense' }],
    ['pending-transactions', 'pending-transactions'],
    ['balance', 'transactions-balance'],
    ['transactions-per-month', 'transactions-per-month'],
    ['top-expense-categories', 'top-expense-categories'],
    ['monthly-balance', 'monthly-balance'],
    ['recent-transactions', 'recent-transactions'],
  ] as const

  expect(queries.map(({ queryKey }) => queryKey)).toEqual(
    requests.map(([key]) => ['metrics', 'studio', key]),
  )
  expect(
    useQueries.mock.calls[0][0].queries.map(({ queryKey }) => queryKey),
  ).toEqual(requests.map(([key]) => ['metrics', 'workshop', key]))

  const transactions = [{ date: '2026-01-01', incomes: 15, expenses: 5 }]
  const balances = [{ date: '2026-01-01', amount: 10 }]
  get.mockReturnValue({ json: async () => ({ transactions, balances }) })

  const signals = queries.map(() => new AbortController().signal)
  const responses = await Promise.all(
    queries.map(({ queryFn }, index) => queryFn({ signal: signals[index] })),
  )

  requests.forEach(([, metric, searchParams], index) => {
    expect(get).toHaveBeenNthCalledWith(
      index + 1,
      `/api/orgs/studio/metrics/${metric}`,
      { searchParams, signal: signals[index], retry: 0 },
    )
  })
  expect(responses[4]).toEqual(transactions)
  expect(responses[6]).toEqual(balances)
  expect(responses[7]).toEqual(transactions)
})

function cardProps() {
  const children: unknown[] = OverviewGrid().props.children

  return children.map((child) => {
    if (!isValidElement<{ isLoading: boolean; refetch?: () => void }>(child)) {
      throw new Error('Expected an Overview card')
    }

    return child.props
  })
}

test('keeps every card loading until the last initial query finishes', () => {
  const loaded = { isFetched: true, isLoading: false, isError: false }
  useQueries.mockReturnValueOnce(
    Array.from({ length: 8 }, (_, index) =>
      index === 6 ? { isFetched: false, isLoading: true } : loaded,
    ),
  )
  useQueries.mockReturnValueOnce(Array.from({ length: 8 }, () => loaded))

  expect(cardProps().map(({ isLoading }) => isLoading)).toEqual(
    Array(8).fill(true),
  )
  expect(cardProps().map(({ isLoading }) => isLoading)).toEqual(
    Array(8).fill(false),
  )
})

test.each([
  { isLoading: true, isError: false },
  { isLoading: false, isError: true },
])('limits retry loading to the retried card (%j)', (retrying) => {
  const refetches = Array.from({ length: 8 }, () => vi.fn())
  useQueries.mockReturnValueOnce(
    refetches.map((refetch, index) => ({
      refetch,
      isFetched: true,
      isLoading: false,
      isError: false,
      ...(index === 5 && { ...retrying, isFetching: true }),
    })),
  )

  const cards = cardProps()
  expect(cards.map(({ isLoading }) => isLoading)).toEqual([
    false,
    false,
    false,
    false,
    false,
    true,
    false,
    false,
  ])
  expect(cards.slice(0, 7).map(({ refetch }) => refetch)).toEqual(
    refetches.slice(0, 7),
  )
})
