import { QueryClient, useQueryClient } from '@tanstack/react-query'
import { Children, isValidElement, type ReactNode } from 'react'
import { toast } from 'sonner'
import { beforeEach, expect, test, vi } from 'vitest'
import { DropdownAuthorHeader } from '@/components/dropdown-author-header'
import {
  AlertDialog,
  AlertDialogDescription,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import {
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu'
import type { ActionResponse } from '@/interfaces/action'
import type { TransactionStatus } from '@/interfaces/transaction'
import {
  deleteTransactionAction,
  updateTransactionStatusAction,
} from '../actions'
import { TransactionActions } from './transaction-actions'

const { useState, setDialog, setPending } = vi.hoisted(() => ({
  useState: vi.fn(),
  setDialog: vi.fn(),
  setPending: vi.fn(),
}))

vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react')>()),
  useState,
  useRef: (current: unknown) => ({ current }),
}))
vi.mock('@tanstack/react-query', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-query')>()),
  useQueryClient: vi.fn(),
}))
vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))
vi.mock('@/hooks/use-org', () => ({ useOrg: () => 'workshop' }))
vi.mock('../actions', () => ({
  deleteTransactionAction: vi.fn(),
  updateTransactionStatusAction: vi.fn(),
}))

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(useQueryClient).mockReturnValue(new QueryClient())
})

function renderActions(
  status: TransactionStatus = 'pending',
  dialog: 'cancel' | 'delete' | null = null,
  pending = false,
) {
  useState
    .mockReturnValueOnce([dialog, setDialog])
    .mockReturnValueOnce([pending, setPending])
  return TransactionActions({
    author: null,
    currentUserId: 'current-user',
    transactionId: 'transaction-1',
    transactionStatus: status,
  })
}

interface ElementProps {
  children?: ReactNode
  disabled?: boolean
  onClick?: () => Promise<void>
  onSelect?: () => void | Promise<void>
  onOpenChange?: (open: boolean) => void
  open?: boolean
}

function descendants(root: ReactNode) {
  return Children.toArray(root).flatMap(
    function collect(node): React.ReactElement<ElementProps>[] {
      if (!isValidElement<ElementProps>(node)) return []
      return [node, ...Children.toArray(node.props.children).flatMap(collect)]
    },
  )
}

function menuItem(root: ReactNode, label: string) {
  return descendants(root).find(
    (node) =>
      node.type === DropdownMenuItem &&
      Children.toArray(node.props.children).includes(label),
  )
}

function dialogElements(root: ReactNode) {
  const dialog = descendants(root).find(
    (node) => node.type === AlertDialog && node.props.open,
  )
  if (!dialog) throw new Error('Expected an open confirmation dialog')
  return dialog
}

function confirmationHandler(root: ReactNode) {
  const button = descendants(dialogElements(root)).find(
    (node) => node.type === Button,
  )
  if (!button?.props.onClick) throw new Error('Expected a confirmation button')
  return button.props.onClick
}

test.each([
  { status: 'pending', label: 'Mark as paid', target: 'paid' },
  { status: 'paid', label: 'Mark as pending', target: 'pending' },
  { status: 'canceled', label: 'Reopen', target: 'pending' },
] as const)('offers the approved actions for $status', async ({
  status,
  label,
  target,
}) => {
  vi.mocked(updateTransactionStatusAction).mockResolvedValueOnce({
    success: true,
  })
  const root = renderActions(status)
  const menu = descendants(root).find(
    (node) => node.type === DropdownMenuContent,
  )
  expect(Children.toArray(menu?.props.children)[0]).toMatchObject({
    type: DropdownAuthorHeader,
    props: { author: null, currentUserId: 'current-user' },
  })
  const labels = ['Mark as paid', 'Mark as pending', 'Reopen']
  expect(labels.filter((label) => menuItem(root, label))).toEqual([label])
  expect(Boolean(menuItem(root, 'Cancel'))).toBe(status !== 'canceled')
  expect(menuItem(root, 'Delete')).toBeDefined()

  await menuItem(root, label)?.props.onSelect?.()

  expect(updateTransactionStatusAction).toHaveBeenCalledExactlyOnceWith(
    'workshop',
    'transaction-1',
    target,
  )
})

test.each([
  'pending',
  'paid',
] as const)('only cancels a %s transaction after confirmation', async (status) => {
  vi.mocked(updateTransactionStatusAction).mockResolvedValueOnce({
    success: true,
  })
  const menu = renderActions(status)
  await menuItem(menu, 'Cancel')?.props.onSelect?.()

  expect(setDialog).toHaveBeenCalledExactlyOnceWith('cancel')
  expect(updateTransactionStatusAction).not.toHaveBeenCalled()
  const root = renderActions(status, 'cancel')
  const dialog = dialogElements(root)
  const description = descendants(dialog).find(
    (node) => node.type === AlertDialogDescription,
  )
  expect(description?.props.children).toBe(
    'This transaction will be excluded from financial totals. You can reopen it later.',
  )

  await confirmationHandler(root)()

  expect(updateTransactionStatusAction).toHaveBeenCalledExactlyOnceWith(
    'workshop',
    'transaction-1',
    'canceled',
  )
  expect(setDialog).toHaveBeenLastCalledWith(null)
})

test.each([
  { dialog: 'cancel', action: updateTransactionStatusAction },
  { dialog: 'delete', action: deleteTransactionAction },
] as const)('keeps the $dialog dialog open and restores controls after expected and unexpected errors', async ({
  dialog,
  action,
}) => {
  const invalidate = vi.spyOn(useQueryClient(), 'invalidateQueries')
  vi.mocked(action)
    .mockRejectedValueOnce(new Error('Connection lost'))
    .mockResolvedValueOnce({ success: false, message: 'Permission denied' })

  const confirm = confirmationHandler(renderActions('pending', dialog))
  await confirm()
  await confirm()

  expect(vi.mocked(toast.error).mock.calls).toEqual([
    ['Something went wrong'],
    ['Permission denied'],
  ])
  expect(setPending.mock.calls).toEqual([[true], [false], [true], [false]])
  expect(setDialog).not.toHaveBeenCalled()
  expect(invalidate).not.toHaveBeenCalled()
})

test.each([
  'status',
  'delete',
] as const)('blocks duplicate and competing submissions during %s', async (operation) => {
  const response = Promise.withResolvers<ActionResponse>()
  vi.mocked(updateTransactionStatusAction).mockReturnValue(response.promise)
  vi.mocked(deleteTransactionAction).mockReturnValue(response.promise)

  const root = renderActions('pending', 'delete')
  const markAsPaid = menuItem(root, 'Mark as paid')?.props.onSelect
  if (!markAsPaid) throw new Error('Expected the paid status action')
  const confirmDelete = confirmationHandler(root)
  const start = operation === 'delete' ? confirmDelete : markAsPaid
  const competing = operation === 'delete' ? markAsPaid : confirmDelete

  const running = start()
  await start()
  await competing()
  dialogElements(root).props.onOpenChange?.(false)

  expect(updateTransactionStatusAction).toHaveBeenCalledTimes(
    operation === 'status' ? 1 : 0,
  )
  expect(deleteTransactionAction).toHaveBeenCalledTimes(
    operation === 'delete' ? 1 : 0,
  )
  expect(setDialog).not.toHaveBeenCalled()
  expect(setPending.mock.calls).toEqual([[true]])

  response.resolve({ success: true })
  await running

  expect(setPending.mock.calls).toEqual([[true], [false]])
  expect(setDialog).toHaveBeenCalledExactlyOnceWith(null)
})

test('disables menu actions and confirmation while submitting', () => {
  const root = renderActions('pending', 'cancel', true)
  const controls = descendants(root).filter(
    (node) => node.type === Button || node.type === DropdownMenuItem,
  )

  expect(controls.length).toBeGreaterThan(0)
  expect(controls.every((node) => node.props.disabled)).toBe(true)
})

test.each([
  { dialog: 'cancel', action: updateTransactionStatusAction },
  { dialog: 'delete', action: deleteTransactionAction },
] as const)('invalidates the current organization queries after $dialog and preserves category options', async ({
  dialog,
  action,
}) => {
  const client = useQueryClient()
  const affected = [
    ['transactions', 'workshop', { status: 'pending', page: '3' }],
    ['transactions', 'workshop', { status: 'paid', page: '1' }],
    ['metrics', 'workshop', 'recent-transactions'],
    ['categories', 'workshop', { page: '2' }],
  ]
  const unaffected = [
    ['transactions', 'another-org'],
    ['metrics', 'another-org', 'pending-transactions'],
    ['categories', 'another-org', { page: '2' }],
    ['categories', 'workshop', 'options'],
  ]
  for (const key of [...affected, ...unaffected]) client.setQueryData(key, [])

  vi.mocked(action).mockResolvedValueOnce({ success: true })
  await confirmationHandler(renderActions('pending', dialog))()

  await vi.waitFor(() => {
    for (const key of affected)
      expect(client.getQueryState(key)?.isInvalidated).toBe(true)
  })
  for (const key of unaffected)
    expect(client.getQueryState(key)?.isInvalidated).toBe(false)
})

test.each([
  { dialog: 'cancel', action: updateTransactionStatusAction },
  { dialog: 'delete', action: deleteTransactionAction },
] as const)('closes the $dialog dialog before the refresh finishes and reports refresh errors separately', async ({
  dialog,
  action,
}) => {
  const refresh = Promise.withResolvers<void>()
  const invalidate = vi
    .spyOn(useQueryClient(), 'invalidateQueries')
    .mockResolvedValueOnce(undefined)
    .mockResolvedValueOnce(undefined)
    .mockReturnValueOnce(refresh.promise)
  vi.mocked(action).mockResolvedValueOnce({
    success: true,
    message: 'Transaction updated',
  })

  await confirmationHandler(renderActions('pending', dialog))()

  expect(setDialog).toHaveBeenCalledExactlyOnceWith(null)
  expect(setPending.mock.calls).toEqual([[true], [false]])
  expect(toast.success).toHaveBeenCalledExactlyOnceWith('Transaction updated')
  expect(toast.warning).not.toHaveBeenCalled()
  await vi.waitFor(() => expect(invalidate).toHaveBeenCalledTimes(3))
  expect(invalidate).toHaveBeenNthCalledWith(
    1,
    { queryKey: ['transactions', 'workshop'] },
    { throwOnError: true },
  )
  expect(invalidate).toHaveBeenNthCalledWith(
    2,
    { queryKey: ['metrics', 'workshop'] },
    { throwOnError: true },
  )
  expect(invalidate).toHaveBeenNthCalledWith(
    3,
    { queryKey: ['categories', 'workshop'], predicate: expect.any(Function) },
    { throwOnError: true },
  )

  refresh.reject(new Error('Could not refetch'))
  await vi.waitFor(() =>
    expect(toast.warning).toHaveBeenCalledExactlyOnceWith(
      'Could not refresh transaction data',
    ),
  )
  expect(toast.error).not.toHaveBeenCalled()
})
