import { HTTPError } from 'ky'
import { beforeEach, expect, test, vi } from 'vitest'
import { createTransaction } from '@/http/transactions/create-transaction'
import { getTransactions } from '@/http/transactions/get-transactions'
import { updateTransactionStatus } from '@/http/transactions/update-transaction-status'
import {
  createTransactionAction,
  getTransactionsAction,
  updateTransactionStatusAction,
} from './actions'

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
vi.mock('@/http/transactions/update-transaction-status', () => ({
  updateTransactionStatus: vi.fn(),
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

test('updates only the status using the supplied organization', async () => {
  vi.mocked(updateTransactionStatus).mockResolvedValueOnce(undefined)

  await expect(
    updateTransactionStatusAction('workshop', 'transaction-1', 'paid'),
  ).resolves.toEqual({
    success: true,
    message: 'Successfully updated transaction status',
  })
  expect(updateTransactionStatus).toHaveBeenCalledExactlyOnceWith({
    org: 'workshop',
    transactionId: 'transaction-1',
    status: 'paid',
  })
})

test('returns the API error in the existing action format', async () => {
  const { default: ky } = await import('ky')
  const api = ky.create({
    fetch: async () =>
      Response.json({ message: 'Permission denied' }, { status: 403 }),
  })
  const error: unknown = await api
    .patch('https://api.example.test')
    .catch((error) => error)
  expect(error).toBeInstanceOf(HTTPError)
  vi.mocked(updateTransactionStatus).mockRejectedValueOnce(error)

  await expect(
    updateTransactionStatusAction('workshop', 'transaction-1', 'canceled'),
  ).resolves.toEqual({
    success: false,
    message: 'Permission denied',
    status: 403,
  })
})
