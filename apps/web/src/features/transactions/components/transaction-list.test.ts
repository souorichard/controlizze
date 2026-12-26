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

test.each([
  [false, 'No transactions yet'],
  [true, 'No transactions found'],
])('shows the transactions empty state with hasActiveFilters=%s', (hasActiveFilters, message) => {
  const html = renderToStaticMarkup(
    createElement(TransactionList, {
      actor: member,
      transactions: [],
      hasActiveFilters,
    }),
  )
  expect(html).toContain(message)
  expect(html).not.toContain('Something went wrong')
  expect(html).not.toContain('Try again')
})

test('offers the individual transactions retry only in the error state', () => {
  const props = {
    actor: member,
    transactions: [],
    hasActiveFilters: true,
    onRetry: vi.fn(),
  }
  const error = renderToStaticMarkup(
    createElement(TransactionList, { ...props, isError: true }),
  )
  const retrying = renderToStaticMarkup(
    createElement(TransactionList, {
      ...props,
      isError: true,
      isRetrying: true,
    }),
  )
  const loading = renderToStaticMarkup(
    createElement(TransactionList, { ...props, isLoading: true }),
  )
  expect(error).toContain('Something went wrong')
  expect(error).toContain('Try again')
  expect(error).not.toContain('No transactions found')
  expect(retrying).toMatch(/<button[^>]* disabled=""/)
  expect(loading).not.toContain('Try again')
  expect(loading).not.toContain('No transactions found')
})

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
  { category: null, label: 'Uncategorized', color: '#6b7280' },
  {
    category: { id: 'mint', name: 'Mint', color: 'var(--chart-10)' },
    label: 'Mint',
    color: 'var(--chart-10)',
  },
  {
    category: { id: 'office', name: 'Office', color: '#ab1076' },
    label: 'Office',
    color: '#ab1076',
  },
])('renders the Transaction category indicator for $label', ({
  category,
  label,
  color,
}) => {
  const html = renderToStaticMarkup(
    createElement(TransactionList, {
      actor: member,
      transactions: [{ ...transaction, category }],
    }),
  )

  expect(html).toContain(`>${label}</p>`)
  expect(html).toContain(`style="background-color:${color}"`)
})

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
  expect(markup).toContain('data-slot="list-item-actions"')
  expect(markup.includes('<button')).toBe(canManage)
  if (!canManage) {
    expect(markup).toMatch(/data-slot="list-item-actions"[^>]*><\/div>/)
    expect(markup).not.toMatch(/<a\b|tabindex=/i)
  }
})

test('keeps the action cell in the same position for mixed ownership and skeletons', () => {
  const markup = renderToStaticMarkup(
    createElement(TransactionList, {
      actor: member,
      transactions: [
        transaction,
        {
          ...transaction,
          id: '019b76c0-0000-7000-8000-000000000004',
          owner: null,
        },
      ],
    }),
  )
  const loading = renderToStaticMarkup(
    createElement(TransactionList, {
      actor: member,
      transactions: undefined,
      isLoading: true,
    }),
  )
  const cells = (html: string) =>
    Array.from(
      html.matchAll(/data-slot="list-item-actions" class="([^"]+)"/g),
      ([, classes]) => classes,
    )

  expect(cells(markup)).toHaveLength(2)
  expect(cells(loading)).toHaveLength(10)
  expect(cells(markup)[0]).toContain('w-9 shrink-0')
  expect(new Set([...cells(markup), ...cells(loading)]).size).toBe(1)
  expect(markup.match(/<button\b/g)).toHaveLength(1)
  expect(loading).not.toContain('<button')
})
