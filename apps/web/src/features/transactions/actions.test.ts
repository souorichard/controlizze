import { beforeEach, expect, test, vi } from 'vitest'
import { createTransaction } from '@/http/transactions/create-transaction'
import { getTransactions } from '@/http/transactions/get-transactions'
import { createTransactionAction, getTransactionsAction } from './actions'

vi.mock('@/http/transactions/create-transaction', () => ({
  createTransaction: vi.fn(),
}))
vi.mock('@/http/transactions/delete-transaction', () => ({
  deleteTransaction: vi.fn(),
}))
vi.mock('@/http/transactions/get-transactions', () => ({
  getTransactions: vi.fn(),
}))
vi.mock('@/http/transactions/update-transaction', () => ({
  updateTransaction: vi.fn(),
}))
vi.mock('@/utils/auth', () => ({
  getCurrentOrg: async () => '[slug]',
}))

beforeEach(() => {
  vi.clearAllMocks()
})

test('uses the supplied organization when the org cookie contains [slug]', async () => {
  const list = {
    transactions: [],
    meta: { page: 2, perPage: 10, total: 11, totalPages: 2 },
  }
  vi.mocked(getTransactions).mockResolvedValue(list)

  await expect(
    getTransactionsAction('workshop', {
      page: '2',
      perPage: '10',
      category: 'supplies',
      status: 'paid',
    }),
  ).resolves.toEqual(list)
  expect(getTransactions).toHaveBeenCalledExactlyOnceWith({
    org: 'workshop',
    filters: { page: 2, perPage: 10, categorySlug: 'supplies', status: 'paid' },
  })
})

test('creates a transaction for the supplied organization', async () => {
  vi.mocked(createTransaction).mockResolvedValue({
    transactionId: '550e8400-e29b-41d4-a716-446655440001',
  })
  const categoryId = '550e8400-e29b-41d4-a716-446655440000'
  const transaction = {
    title: 'Supplies',
    type: 'expense',
    amount: 10,
    status: 'paid',
    transactionDate: '2026-12-04',
  } as const

  await expect(
    createTransactionAction('workshop', {
      ...transaction,
      category: categoryId,
    }),
  ).resolves.toEqual({
    success: true,
    message: 'Successfully created transaction',
  })
  expect(createTransaction).toHaveBeenCalledExactlyOnceWith({
    org: 'workshop',
    categoryId,
    ...transaction,
  })
})
