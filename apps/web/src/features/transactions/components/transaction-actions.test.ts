import { QueryClient, useQueryClient } from '@tanstack/react-query'
import { isValidElement } from 'react'
import { toast } from 'sonner'
import { beforeEach, expect, test, vi } from 'vitest'
import { deleteTransactionAction } from '../actions'
import { TransactionActions } from './transaction-actions'

const { useState, setOpen, setDeleting } = vi.hoisted(() => ({
  useState: vi.fn(),
  setOpen: vi.fn(),
  setDeleting: vi.fn(),
}))

vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react')>()),
  useState,
}))
vi.mock('@tanstack/react-query', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-query')>()),
  useQueryClient: vi.fn(),
}))
vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))
vi.mock('@/hooks/use-org', () => ({ useOrg: () => 'workshop' }))
vi.mock('../actions', () => ({ deleteTransactionAction: vi.fn() }))

beforeEach(() => {
  vi.clearAllMocks()
  useState
    .mockReturnValueOnce([true, setOpen])
    .mockReturnValueOnce([false, setDeleting])
})

function confirmationHandler() {
  const [, content]: unknown[] = TransactionActions({
    transactionId: 'transaction-1',
  }).props.children
  if (!isValidElement<{ children: unknown[] }>(content)) {
    throw new Error('Expected the delete confirmation dialog')
  }
  const [, footer] = content.props.children
  if (!isValidElement<{ children: unknown[] }>(footer)) {
    throw new Error('Expected confirmation actions')
  }
  const [, confirm] = footer.props.children
  if (!isValidElement<{ onClick: () => Promise<void> }>(confirm)) {
    throw new Error('Expected the confirmation button')
  }
  return confirm.props.onClick
}

test('keeps the dialog open and restores loading after both kinds of failure', async () => {
  const client = new QueryClient()
  const invalidate = vi.spyOn(client, 'invalidateQueries')
  vi.mocked(useQueryClient).mockReturnValueOnce(client)
  vi.mocked(deleteTransactionAction)
    .mockRejectedValueOnce(new Error('Connection lost'))
    .mockResolvedValueOnce({ success: false, message: 'Permission denied' })

  const confirm = confirmationHandler()
  await confirm()
  await confirm()

  expect(vi.mocked(toast.error).mock.calls).toEqual([
    ['Something went wrong'],
    ['Permission denied'],
  ])
  expect(setDeleting.mock.calls).toEqual([[true], [false], [true], [false]])
  expect(setOpen).not.toHaveBeenCalled()
  expect(invalidate).not.toHaveBeenCalled()
})

test('closes after deletion and separates a failed refresh from the mutation', async () => {
  const client = new QueryClient()
  const invalidate = vi
    .spyOn(client, 'invalidateQueries')
    .mockRejectedValueOnce(new Error('Cache unavailable'))
  vi.mocked(useQueryClient).mockReturnValueOnce(client)
  vi.mocked(deleteTransactionAction).mockResolvedValueOnce({
    success: true,
    message: 'Transaction deleted',
  })

  await confirmationHandler()()

  expect(setDeleting.mock.calls).toEqual([[true], [false]])
  expect(setOpen).toHaveBeenCalledExactlyOnceWith(false)
  expect(invalidate).toHaveBeenNthCalledWith(1, {
    queryKey: ['transactions', 'workshop'],
  })
  expect(invalidate).toHaveBeenNthCalledWith(2, {
    queryKey: ['metrics', 'workshop'],
  })
  expect(toast.success).toHaveBeenCalledExactlyOnceWith('Transaction deleted')
  await vi.waitFor(() => {
    expect(toast.warning).toHaveBeenCalledExactlyOnceWith(
      'Could not refresh transactions and metrics',
    )
  })
  expect(toast.error).not.toHaveBeenCalled()
})
