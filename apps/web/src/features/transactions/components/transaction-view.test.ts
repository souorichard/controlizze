import { Children, isValidElement, type ReactNode } from 'react'
import { beforeEach, expect, test, vi } from 'vitest'
import type { Transaction } from '@/interfaces/transaction'
import { TransactionList } from './transaction-list'
import { TransactionView } from './transaction-view'

const { useQuery, useSearchParams, getTransactionsAction, router } = vi.hoisted(
  () => ({
    useQuery: vi.fn(),
    useSearchParams: vi.fn(),
    getTransactionsAction: vi.fn(),
    router: { replace: vi.fn() },
  }),
)

vi.mock('@tanstack/react-query', () => ({ useQuery }))
vi.mock('next/navigation', () => ({
  usePathname: () => '/orgs/workshop/transactions',
  useRouter: () => router,
  useSearchParams,
}))
vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react')>()),
  useCallback: (callback: unknown) => callback,
  useEffect: (effect: () => void) => effect(),
}))
vi.mock('@/hooks/use-org', () => ({ useOrg: () => 'workshop' }))
vi.mock('../actions', () => ({ getTransactionsAction }))
vi.mock('./transaction-list', () => ({ TransactionList: () => null }))

const actor = {
  id: '019b76c0-0000-7000-8000-000000000001',
  role: 'member',
} as const
const freshResult = {
  data: {
    transactions: [],
    meta: { page: 3, perPage: 10, total: 11, totalPages: 2 },
  },
  isSuccess: true,
  isLoading: false,
  isFetching: false,
  isError: false,
  isStale: false,
  isPlaceholderData: false,
}

beforeEach(() => {
  vi.resetAllMocks()
  useSearchParams.mockReturnValue(
    new URLSearchParams('status=pending&category=supplies&page=3'),
  )
})

test('returns to the last available page while preserving all filters', () => {
  useQuery.mockReturnValueOnce(freshResult)

  TransactionView({ actor })

  expect(router.replace).toHaveBeenCalledExactlyOnceWith(
    '/orgs/workshop/transactions?status=pending&category=supplies&page=2',
    { scroll: false },
  )
})

test('removes page from the URL when no results remain and stays on the first page', () => {
  const emptyData = {
    ...freshResult.data,
    meta: { ...freshResult.data.meta, total: 0, totalPages: 0 },
  }
  useQuery.mockReturnValueOnce({ ...freshResult, data: emptyData })
  TransactionView({ actor })

  expect(router.replace).toHaveBeenCalledExactlyOnceWith(
    '/orgs/workshop/transactions?status=pending&category=supplies',
    { scroll: false },
  )

  useSearchParams.mockReturnValueOnce(
    new URLSearchParams('status=pending&category=supplies'),
  )
  useQuery.mockReturnValueOnce({
    ...freshResult,
    data: { ...emptyData, meta: { ...emptyData.meta, page: 1 } },
  })
  TransactionView({ actor })
  expect(router.replace).toHaveBeenCalledOnce()
})

test.each([
  {
    state: 'loading',
    result: { isLoading: true, isSuccess: false, data: undefined },
  },
  { state: 'refetching', result: { isFetching: true } },
  { state: 'query error', result: { isError: true, isSuccess: false } },
  { state: 'stale data', result: { isStale: true } },
  { state: 'placeholder data', result: { isPlaceholderData: true } },
  {
    state: 'data from another page',
    result: {
      data: {
        ...freshResult.data,
        meta: { ...freshResult.data.meta, page: 2 },
      },
    },
  },
])('does not change the page with $state', ({ result }) => {
  useQuery.mockReturnValueOnce({ ...freshResult, ...result })

  TransactionView({ actor })

  expect(router.replace).not.toHaveBeenCalled()
})

test('shows the refetched rows for the current filter without navigating away', async () => {
  useSearchParams.mockReturnValue(
    new URLSearchParams('status=pending&category=supplies'),
  )
  const pendingRow = { id: 'transaction-1', status: 'pending' }
  const filteredData = {
    ...freshResult.data,
    meta: { ...freshResult.data.meta, page: 1, total: 0, totalPages: 0 },
  }

  useQuery.mockReturnValueOnce({
    ...freshResult,
    data: {
      transactions: [pendingRow],
      meta: { page: 1, perPage: 10, total: 1, totalPages: 1 },
    },
  })
  expect(listRows(TransactionView({ actor }))).toEqual([pendingRow])

  const [{ queryKey, queryFn }] = useQuery.mock.calls[0]
  expect(queryKey).toEqual([
    'transactions',
    'workshop',
    {
      page: '1',
      perPage: '10',
      status: 'pending',
      category: 'supplies',
    },
  ])
  getTransactionsAction.mockResolvedValueOnce(filteredData)
  useQuery.mockReturnValueOnce({ ...freshResult, data: await queryFn() })

  expect(listRows(TransactionView({ actor }))).toEqual([])
  expect(getTransactionsAction).toHaveBeenCalledExactlyOnceWith(
    'workshop',
    queryKey[2],
  )
  expect(router.replace).not.toHaveBeenCalled()
})

function listRows(node: ReactNode): Transaction[] | undefined {
  if (
    !isValidElement<{ children?: ReactNode; transactions?: Transaction[] }>(
      node,
    )
  ) {
    return undefined
  }
  if (node.type === TransactionList) return node.props.transactions
  return Children.toArray(node.props.children).flatMap(
    (child) => listRows(child) ?? [],
  )
}
