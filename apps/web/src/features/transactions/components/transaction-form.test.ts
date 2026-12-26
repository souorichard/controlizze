import {
  QueryClient,
  QueryObserver,
  useQueryClient,
} from '@tanstack/react-query'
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
  if (isDialog) {
    expect(back).toHaveBeenCalledOnce()
    expect(replace).not.toHaveBeenCalled()
  } else {
    expect(replace).toHaveBeenCalledExactlyOnceWith(
      '/orgs/workshop/transactions',
    )
    expect(back).not.toHaveBeenCalled()
  }
  await vi.waitFor(() => expect(invalidate).toHaveBeenCalledTimes(3))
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
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false } },
  })
  const queryFn = vi.fn().mockRejectedValue(new Error('Cache unavailable'))
  const unsubscribe = ['transactions', 'metrics'].map((domain) => {
    const queryKey = [domain, 'workshop']
    client.setQueryData(queryKey, [])
    return new QueryObserver(client, { queryKey, queryFn }).subscribe(() => {})
  })
  vi.mocked(useQueryClient).mockReturnValueOnce(client)
  vi.mocked(createTransactionAction).mockResolvedValueOnce({
    success: true,
    message: 'Transaction created',
  })

  renderToStaticMarkup(createElement(TransactionForm, { isDialog: true }))
  const [submit] = handleSubmit.mock.calls[0]
  await submit(values)

  expect(toast.success).toHaveBeenCalledExactlyOnceWith('Transaction created')
  expect(back).toHaveBeenCalledOnce()
  await vi.waitFor(() => {
    expect(toast.warning).toHaveBeenCalledExactlyOnceWith(
      'Could not refresh transaction data',
    )
  })
  expect(toast.error).not.toHaveBeenCalled()
  expect(queryFn).toHaveBeenCalledTimes(2)
  for (const stop of unsubscribe) stop()
  client.clear()
})

test('refreshes a list that unmounts during form dismissal when it mounts again', async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false } },
  })
  const queryKey = ['transactions', 'workshop', { page: '2' }]
  const queryFn = vi.fn().mockResolvedValue(['updated transaction'])
  client.setQueryData(queryKey, ['prior transaction'])
  const observer = new QueryObserver(client, { queryKey, queryFn })
  const unsubscribe = observer.subscribe(() => {})
  back.mockImplementationOnce(unsubscribe)
  vi.mocked(useQueryClient).mockReturnValueOnce(client)
  vi.mocked(updateTransactionAction).mockResolvedValueOnce({ success: true })
  renderToStaticMarkup(
    createElement(TransactionForm, {
      transaction: existingTransaction,
      isDialog: true,
    }),
  )

  await handleSubmit.mock.calls[0][0](values)
  await vi.waitFor(() =>
    expect(client.getQueryState(queryKey)?.isInvalidated).toBe(true),
  )
  expect(back).toHaveBeenCalledOnce()
  expect(queryFn).not.toHaveBeenCalled()

  const stop = observer.subscribe(() => {})
  await vi.waitFor(() =>
    expect(client.getQueryData(queryKey)).toEqual(['updated transaction']),
  )
  expect(queryFn).toHaveBeenCalledOnce()
  stop()
  client.clear()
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
