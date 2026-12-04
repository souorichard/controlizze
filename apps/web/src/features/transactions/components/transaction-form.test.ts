import { QueryClient, useQueryClient } from '@tanstack/react-query'
import { beforeEach, expect, test, vi } from 'vitest'
import { createTransactionAction } from '../actions'
import type { CreateTransactionData } from '../schemas'
import { TransactionForm } from './transaction-form'

const { back, handleSubmit, replace } = vi.hoisted(() => ({
  back: vi.fn(),
  handleSubmit:
    vi.fn<(submit: (values: CreateTransactionData) => Promise<void>) => void>(),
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
    formState: { errors: {}, isDirty: true, isSubmitting: false },
  }),
}))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock('@/components/selects/category-select', () => ({
  CategorySelect: () => null,
}))
vi.mock('@/hooks/use-org', () => ({ useOrg: () => 'workshop' }))
vi.mock('../actions', () => ({ createTransactionAction: vi.fn() }))

beforeEach(() => {
  vi.clearAllMocks()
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

  const values: CreateTransactionData = {
    title: 'Supplies',
    type: 'expense',
    category: '550e8400-e29b-41d4-a716-446655440000',
    amount: 10,
    status: 'paid',
    transactionDate: '2026-12-04',
  }

  TransactionForm({ isDialog })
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
