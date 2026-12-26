import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test, vi } from 'vitest'
import type { Transaction } from '@/interfaces/transaction'
import { RecentTransactionsCard } from './recent-transactions-card'

vi.mock('@/hooks/use-org', () => ({ useOrg: () => 'studio' }))

const transaction: Transaction = {
  id: 'office',
  title: 'Office rent',
  description: null,
  type: 'expense',
  category: null,
  amount: 90,
  status: 'paid',
  transactionDate: '2026-12-02T12:00:00.000Z',
  owner: null,
  createdAt: '2026-12-01T12:00:00.000Z',
}

test.each([
  { isLoading: true, data: undefined, expectedRows: 5 },
  { isLoading: false, data: [transaction], expectedRows: 1 },
])('keeps Overview rows without an actions cell, isLoading=$isLoading', ({
  isLoading,
  data,
  expectedRows,
}) => {
  const html = renderToStaticMarkup(
    createElement(RecentTransactionsCard, { data, isLoading }),
  )

  expect(html.match(/data-slot="list-item"/g)).toHaveLength(expectedRows)
  expect(html).not.toContain('data-slot="list-item-actions"')
  expect(html).toContain('href="/orgs/studio/transactions"')
  if (!isLoading) expect(html).toContain('Office rent')
})

test('shows neutral for Uncategorized and retains the stored Mint color in Recent transactions', () => {
  const html = renderToStaticMarkup(
    createElement(RecentTransactionsCard, {
      data: [
        transaction,
        {
          ...transaction,
          id: 'travel',
          title: 'Travel',
          category: { id: 'mint', name: 'Mint', color: 'var(--chart-10)' },
        },
      ],
    }),
  )

  expect(html).toContain('>Uncategorized</p>')
  expect(html).toContain('style="background-color:#6b7280"')
  expect(html).toContain('>Mint</p>')
  expect(html).toContain('style="background-color:var(--chart-10)"')
})
