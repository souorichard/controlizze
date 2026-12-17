import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test, vi } from 'vitest'
import type { Transaction } from '@/interfaces/transaction'
import { TransactionList } from './transaction-list'

vi.mock('./transaction-actions', () => ({
  TransactionActions: ({ transactionStatus }: { transactionStatus: string }) =>
    createElement(
      'button',
      { type: 'button' },
      `Actions for ${transactionStatus}`,
    ),
}))

const member = {
  id: '019b76c0-0000-7000-8000-000000000001',
  role: 'member',
} as const

const transaction: Transaction = {
  id: '019b76c0-0000-7000-8000-000000000002',
  title: 'Office supplies',
  description: null,
  type: 'expense',
  category: null,
  amount: 12.5,
  status: 'pending',
  transactionDate: '2026-12-04T12:00:00.000Z',
  owner: { id: member.id, name: 'Alex', avatarUrl: null },
  createdAt: '2026-12-04T12:00:00.000Z',
}

test.each([
  { role: 'admin', owner: 'another user', canManage: true },
  { role: 'admin', owner: null, canManage: true },
  { role: 'member', owner: 'current user', canManage: true },
  { role: 'member', owner: 'another user', canManage: false },
  { role: 'member', owner: null, canManage: false },
  { role: 'billing', owner: 'current user', canManage: false },
] as const)('renders row actions according to RBAC for $role and owner $owner', ({
  role,
  owner,
  canManage,
}) => {
  const ownerId =
    owner === 'current user'
      ? member.id
      : '019b76c0-0000-7000-8000-000000000003'
  const markup = renderToStaticMarkup(
    createElement(TransactionList, {
      actor: { ...member, role },
      transactions: [
        {
          ...transaction,
          owner:
            owner === null
              ? null
              : { id: ownerId, name: 'Alex', avatarUrl: null },
        },
      ],
    }),
  )

  expect(markup).toContain('Uncategorized')
  expect(markup.includes('Actions for pending')).toBe(canManage)
})
