import { QueryClient, useQueryClient } from '@tanstack/react-query'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { toast } from 'sonner'
import { beforeEach, expect, test, vi } from 'vitest'
import type { Recurrence } from '@/interfaces/recurrence'
import { createRecurrenceAction, updateRecurrenceAction } from '../actions'
import type { RecurrenceData } from '../schemas'
import { RecurrenceForm } from './recurrence-form'

const { back, handleSubmit } = vi.hoisted(() => ({
  back: vi.fn(),
  handleSubmit:
    vi.fn<(submit: (values: RecurrenceData) => Promise<void>) => void>(),
}))

vi.mock('@tanstack/react-query', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-query')>()),
  useQueryClient: vi.fn(),
}))
vi.mock('next/navigation', () => ({ useRouter: () => ({ back }) }))
vi.mock('react-hook-form', () => ({
  Controller: () => null,
  useForm: () => ({
    control: {},
    register: () => ({}),
    handleSubmit,
    formState: { errors: {}, isDirty: true, isSubmitting: false },
  }),
  useWatch: () => [1, 'monthly'],
}))
vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))
vi.mock('@/hooks/use-org', () => ({ useOrg: () => 'workshop' }))
vi.mock('../actions', () => ({
  createRecurrenceAction: vi.fn(),
  updateRecurrenceAction: vi.fn(),
}))

beforeEach(() => {
  vi.clearAllMocks()
})

const values: RecurrenceData = {
  title: 'Office rent',
  type: 'expense',
  category: '550e8400-e29b-41d4-a716-446655440000',
  amount: 10,
  status: 'active',
  frequency: 'monthly',
  interval: 1,
  startDate: '2026-12-01',
}

const recurrence: Recurrence = {
  ...values,
  id: 'recurrence-1',
  category: null,
  description: null,
  endDate: null,
  lastGeneratedAt: null,
  nextExecutionDate: values.startDate,
  isScheduleEnded: false,
  owner: null,
  createdAt: values.startDate,
}

test.each([
  {
    status: 'active',
    startDate: values.startDate,
    impact: true,
    editing: false,
  },
  { status: 'active', startDate: '2100-01-01', impact: true, editing: false },
  {
    status: 'paused',
    startDate: values.startDate,
    impact: false,
    editing: false,
  },
  {
    status: 'canceled',
    startDate: values.startDate,
    impact: false,
    editing: false,
  },
  {
    status: 'active',
    startDate: values.startDate,
    impact: false,
    editing: true,
  },
] as const)('refreshes the affected queries after submitting $status on $startDate (edit: $editing)', async ({
  status,
  startDate,
  impact,
  editing,
}) => {
  const client = new QueryClient()
  const recurrenceKey = ['recurrences', 'workshop', { page: '2' }]
  const optionsKey = ['categories', 'workshop', 'options']
  const transactionKeys = [
    ['transactions', 'workshop', { page: '1' }],
    ['metrics', 'workshop', 'recent-transactions'],
    ['categories', 'workshop', { page: '1' }],
  ]
  for (const key of [recurrenceKey, optionsKey, ...transactionKeys]) {
    client.setQueryData(key, [])
  }
  vi.mocked(useQueryClient).mockReturnValueOnce(client)
  const action = editing ? updateRecurrenceAction : createRecurrenceAction
  vi.mocked(action).mockResolvedValueOnce({ success: true, message: 'Saved' })
  renderToStaticMarkup(
    createElement(RecurrenceForm, {
      isDialog: true,
      recurrence: editing ? recurrence : undefined,
    }),
  )

  await handleSubmit.mock.calls[0][0]({ ...values, status, startDate })

  expect(back).toHaveBeenCalledOnce()
  expect(action).toHaveBeenCalledOnce()
  expect(toast.success).toHaveBeenCalledExactlyOnceWith('Saved')
  await vi.waitFor(() => {
    expect(client.getQueryState(recurrenceKey)?.isInvalidated).toBe(true)
    for (const key of transactionKeys) {
      expect(client.getQueryState(key)?.isInvalidated).toBe(impact)
    }
  })
  expect(client.getQueryState(optionsKey)?.isInvalidated).toBe(false)
  client.clear()
})

test('leaves all queries intact when persistence is rejected', async () => {
  const client = new QueryClient()
  const invalidate = vi.spyOn(client, 'invalidateQueries')
  vi.mocked(useQueryClient).mockReturnValueOnce(client)
  vi.mocked(createRecurrenceAction).mockResolvedValueOnce({
    success: false,
    message: 'Recurrence could not be created',
  })
  renderToStaticMarkup(createElement(RecurrenceForm, { isDialog: true }))

  await handleSubmit.mock.calls[0][0](values)

  expect(toast.error).toHaveBeenCalledExactlyOnceWith(
    'Recurrence could not be created',
  )
  expect(invalidate).not.toHaveBeenCalled()
  expect(back).not.toHaveBeenCalled()
  client.clear()
})
