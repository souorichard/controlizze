import { QueryClient, useQueryClient } from '@tanstack/react-query'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import type { FieldErrors } from 'react-hook-form'
import { toast } from 'sonner'
import { beforeEach, expect, test, vi } from 'vitest'
import type { Transaction } from '@/interfaces/transaction'
import { createTransactionAction, updateTransactionAction } from '../actions'
import type { TransactionData } from '../schemas'
import { TransactionForm } from './transaction-form'

const { back, getFormErrors, handleSubmit, replace } = vi.hoisted(() => ({
  back: vi.fn(),
  getFormErrors: vi.fn<() => FieldErrors<TransactionData>>(() => ({})),
  handleSubmit:
    vi.fn<(submit: (values: TransactionData) => Promise<void>) => void>(),
  replace: vi.fn(),
}))

vi.mock('@tanstack/react-query', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-query')>()),
  useQueryClient: vi.fn(),
}))
vi.mock('next/navigation', () => ({ useRouter: () => ({ back, replace }) }))
vi.mock('react-hook-form', () => ({
  Controller: () => null,
  useForm: () => ({
    control: {},
    register: () => ({}),
    handleSubmit,
    formState: { errors: getFormErrors(), isDirty: true, isSubmitting: false },
  }),
}))
vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))
vi.mock('@/components/selects/category-select', () => ({
  CategorySelect: () => null,
}))
vi.mock('@/hooks/use-org', () => ({ useOrg: () => 'workshop' }))
vi.mock('../actions', () => ({
  createTransactionAction: vi.fn(),
  updateTransactionAction: vi.fn(),
}))

beforeEach(() => {
  vi.clearAllMocks()
})

const values: TransactionData = {
  title: 'Supplies',
  type: 'expense',
  category: '550e8400-e29b-41d4-a716-446655440000',
  amount: 10,
  status: 'paid',
  transactionDate: '2026-12-04',
}

const existingTransaction: Transaction = {
  ...values,
  id: 'transaction-1',
  category: null,
  description: null,
  owner: null,
  createdAt: '2026-12-04',
}

test('renders the transaction date error and shows the status error only once', () => {
  vi.mocked(useQueryClient).mockReturnValueOnce(new QueryClient())
  getFormErrors.mockReturnValueOnce({
    status: { type: 'invalid_type', message: 'Select a status' },
    transactionDate: {
      type: 'too_small',
      message: 'Select a transaction date',
    },
  })

  const markup = renderToStaticMarkup(createElement(TransactionForm))

  expect(markup.match(/>Select a status</g)).toHaveLength(1)
  expect(markup.match(/>Select a transaction date</g)).toHaveLength(1)
})

test.each([
  true,
  false,
])('navigates before refetches finish (dialog: %s)', async (isDialog) => {
  const client = new QueryClient()
  // Simulate refetches that are still pending when navigation starts.
  const invalidate = vi
    .spyOn(client, 'invalidateQueries')
    .mockReturnValue(new Promise<void>(() => {}))
  vi.mocked(useQueryClient).mockReturnValue(client)
  vi.mocked(createTransactionAction).mockResolvedValue({ success: true })

  renderToStaticMarkup(createElement(TransactionForm, { isDialog }))
  const [submit] = handleSubmit.mock.calls[0]
  await submit(values)

  expect(createTransactionAction).toHaveBeenCalledExactlyOnceWith(
    'workshop',
    values,
  )
  expect(invalidate.mock.calls).toEqual([
    [{ queryKey: ['transactions', 'workshop'] }],
    [{ queryKey: ['metrics', 'workshop'] }],
  ])

  if (isDialog) {
    expect(back).toHaveBeenCalledOnce()
    expect(replace).not.toHaveBeenCalled()
  } else {
    expect(replace).toHaveBeenCalledExactlyOnceWith(
      '/orgs/workshop/transactions',
    )
    expect(back).not.toHaveBeenCalled()
  }
})

test.each([
  { transaction: undefined, action: createTransactionAction, id: [] },
  {
    transaction: existingTransaction,
    action: updateTransactionAction,
    id: [existingTransaction.id],
  },
])('keeps the form open and can resubmit the same data after a rejection', async ({
  transaction,
  action,
  id,
}) => {
  const client = new QueryClient()
  const invalidate = vi.spyOn(client, 'invalidateQueries')
  vi.mocked(useQueryClient).mockReturnValueOnce(client)
  vi.mocked(action)
    .mockRejectedValueOnce(new Error('Connection lost'))
    .mockResolvedValueOnce({ success: false, message: 'Invalid amount' })

  renderToStaticMarkup(
    createElement(TransactionForm, { transaction, isDialog: true }),
  )
  const [submit] = handleSubmit.mock.calls[0]
  await submit(values)
  await submit(values)

  expect(vi.mocked(toast.error).mock.calls).toEqual([
    ['Something went wrong'],
    ['Invalid amount'],
  ])
  expect(action).toHaveBeenNthCalledWith(1, 'workshop', ...id, values)
  expect(action).toHaveBeenNthCalledWith(2, 'workshop', ...id, values)
  expect(invalidate).not.toHaveBeenCalled()
  expect(back).not.toHaveBeenCalled()
  expect(replace).not.toHaveBeenCalled()
})

test('still closes the form when the mutation succeeds and refetching rejects', async () => {
  const client = new QueryClient()
  const invalidate = vi
    .spyOn(client, 'invalidateQueries')
    .mockRejectedValueOnce(new Error('Cache unavailable'))
  vi.mocked(useQueryClient).mockReturnValueOnce(client)
  vi.mocked(createTransactionAction).mockResolvedValueOnce({
    success: true,
    message: 'Transaction created',
  })

  renderToStaticMarkup(createElement(TransactionForm, { isDialog: true }))
  const [submit] = handleSubmit.mock.calls[0]
  await submit(values)

  expect(invalidate).toHaveBeenCalledTimes(2)
  expect(toast.success).toHaveBeenCalledExactlyOnceWith('Transaction created')
  await vi.waitFor(() => {
    expect(toast.warning).toHaveBeenCalledExactlyOnceWith(
      'Could not refresh transactions and metrics',
    )
  })
  expect(toast.error).not.toHaveBeenCalled()
  expect(back).toHaveBeenCalledOnce()
})

test('does not report a persistence error when navigation fails after creation', async () => {
  vi.mocked(useQueryClient).mockReturnValueOnce(new QueryClient())
  vi.mocked(createTransactionAction).mockResolvedValueOnce({
    success: true,
    message: 'Transaction created',
  })
  replace.mockImplementationOnce(() => {
    throw new Error('Navigation unavailable')
  })

  renderToStaticMarkup(createElement(TransactionForm))
  const [submit] = handleSubmit.mock.calls[0]
  await expect(submit(values)).rejects.toThrow('Navigation unavailable')

  expect(toast.success).toHaveBeenCalledExactlyOnceWith('Transaction created')
  expect(toast.error).not.toHaveBeenCalled()
})
