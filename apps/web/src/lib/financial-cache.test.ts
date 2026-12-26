import { QueryClient, QueryObserver } from '@tanstack/react-query'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import {
  invalidateCategoryData,
  invalidateRecurrenceData,
  invalidateTransactionData,
} from './financial-cache'

const org = 'workshop'
const otherOrg = 'studio'
const metrics = [
  'incomes',
  'expenses',
  'pending-transactions',
  'balance',
  'transactions-per-month',
  'top-expense-categories',
  'monthly-balance',
  'recent-transactions',
]

const queryGroups = {
  transactions: [
    ['transactions', org, { page: '1', category: 'office' }],
    ['transactions', org, { page: '2', status: 'paid' }],
  ],
  recurrences: [
    ['recurrences', org, { page: '1', category: 'office' }],
    ['recurrences', org, { page: '2', frequency: 'monthly' }],
  ],
  categories: [
    ['categories', org, { page: '1', name: 'Office' }],
    ['categories', org, { page: '2' }],
  ],
  options: [['categories', org, 'options']],
  categoryMetrics: [
    ['metrics', org, 'top-expense-categories'],
    ['metrics', org, 'recent-transactions'],
  ],
  otherMetrics: metrics
    .filter(
      (metric) =>
        !['top-expense-categories', 'recent-transactions'].includes(metric),
    )
    .map((metric) => ['metrics', org, metric]),
}

const transactionsChanged = [
  'transactions',
  'categories',
  'categoryMetrics',
  'otherMetrics',
] as const

let client: QueryClient

beforeEach(() => {
  client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false } },
  })
})

afterEach(() => client.clear())

test.each([
  {
    operation: 'create category',
    invalidate: () => invalidateCategoryData(client, org, 'create'),
    affected: ['categories', 'options'],
  },
  {
    operation: 'rename or recolor category',
    invalidate: () => invalidateCategoryData(client, org, 'update'),
    affected: [
      'categories',
      'options',
      'transactions',
      'recurrences',
      'categoryMetrics',
    ],
  },
  {
    operation: 'delete category',
    invalidate: () => invalidateCategoryData(client, org, 'delete'),
    affected: [
      'categories',
      'options',
      'transactions',
      'recurrences',
      'categoryMetrics',
    ],
  },
  {
    operation: 'write transaction',
    invalidate: () => invalidateTransactionData(client, org),
    affected: transactionsChanged,
  },
  {
    operation: 'create active recurrence',
    invalidate: () => invalidateRecurrenceData(client, org, 'active'),
    affected: ['recurrences', ...transactionsChanged],
  },
  {
    operation: 'create paused recurrence',
    invalidate: () => invalidateRecurrenceData(client, org, 'paused'),
    affected: ['recurrences'],
  },
  {
    operation: 'create canceled recurrence',
    invalidate: () => invalidateRecurrenceData(client, org, 'canceled'),
    affected: ['recurrences'],
  },
  {
    operation: 'edit, change status or delete recurrence',
    invalidate: () => invalidateRecurrenceData(client, org),
    affected: ['recurrences'],
  },
])('invalidates only the affected queries after $operation', async ({
  invalidate,
  affected,
}) => {
  const expected: readonly string[] = affected
  const unrelatedKey = ['orgs']
  client.setQueryData(unrelatedKey, [])

  for (const key of Object.values(queryGroups).flat()) {
    const [domain, , ...params] = key
    client.setQueryData(key, [])
    client.setQueryData([domain, otherOrg, ...params], [])
  }

  await invalidate()

  for (const [group, keys] of Object.entries(queryGroups)) {
    for (const key of keys) {
      const [domain, , ...params] = key
      expect(client.getQueryState(key)?.isInvalidated).toBe(
        expected.includes(group),
      )
      expect(
        client.getQueryState([domain, otherOrg, ...params])?.isInvalidated,
      ).toBe(false)
    }
  }
  expect(client.getQueryState(unrelatedKey)?.isInvalidated).toBe(false)
})

test('refetches the three views of a linked category after renaming and deleting it', async () => {
  let category: { name: string; color: string } | null = {
    name: 'Office',
    color: '#292929',
  }
  const linkedKeys = [
    ['transactions', org, { page: '1' }],
    ['recurrences', org, { page: '1' }],
    ['metrics', org, 'recent-transactions'],
  ]
  const unsubscribe = linkedKeys.map((queryKey) => {
    client.setQueryData(queryKey, { id: 'record', category })
    return new QueryObserver(client, {
      queryKey,
      queryFn: async () => ({ id: 'record', category }),
    }).subscribe(() => {})
  })
  const topKey = ['metrics', org, 'top-expense-categories']
  client.setQueryData(topKey, 'Office')
  const stopTop = new QueryObserver(client, {
    queryKey: topKey,
    queryFn: async () => category?.name ?? 'Uncategorized',
  }).subscribe(() => {})

  category = { name: 'Workspace', color: '#4a8c10' }
  await invalidateCategoryData(client, org, 'update')

  for (const key of linkedKeys) {
    expect(client.getQueryData(key)).toEqual({ id: 'record', category })
  }
  expect(client.getQueryData(topKey)).toBe('Workspace')

  category = null
  await invalidateCategoryData(client, org, 'delete')

  for (const key of linkedKeys) {
    expect(client.getQueryData(key)).toEqual({ id: 'record', category: null })
  }
  expect(client.getQueryData(topKey)).toBe('Uncategorized')
  for (const stop of unsubscribe) stop()
  stopTop()
})

test('refreshes category usage after changing transactions and keeps the selector options', async () => {
  const queryKey = ['categories', org, { page: '1' }]
  const optionsKey = ['categories', org, 'options']
  const before = {
    transactionsCount: 1,
    incomesCount: 1,
    expensesCount: 0,
    isLastUsed: false,
  }
  const after = {
    transactionsCount: 2,
    incomesCount: 1,
    expensesCount: 1,
    isLastUsed: true,
  }
  const categories = vi.fn().mockResolvedValue(after)
  const options = vi.fn().mockResolvedValue(['Office'])
  client.setQueryData(queryKey, before)
  client.setQueryData(optionsKey, ['Office'])
  const stopCategories = new QueryObserver(client, {
    queryKey,
    queryFn: categories,
  }).subscribe(() => {})
  const stopOptions = new QueryObserver(client, {
    queryKey: optionsKey,
    queryFn: options,
  }).subscribe(() => {})

  await invalidateTransactionData(client, org)

  expect(categories).toHaveBeenCalledOnce()
  expect(client.getQueryData(queryKey)).toEqual(after)
  expect(options).not.toHaveBeenCalled()
  expect(client.getQueryData(optionsKey)).toEqual(['Office'])
  stopCategories()
  stopOptions()
})
