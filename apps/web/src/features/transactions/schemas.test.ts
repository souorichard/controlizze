import { expect, test } from 'vitest'
import { transactionSchema } from './schemas'

const transaction = {
  title: 'Supplies',
  type: 'expense',
  category: '550e8400-e29b-41d4-a716-446655440000',
  amount: 0.01,
  status: 'paid',
  transactionDate: '2026-12-04',
}

test.each([
  ['title', '', 'Enter a title'],
  ['description', false, 'Enter a valid description'],
  ['type', undefined, 'Select a type'],
  ['type', 'transfer', 'Select a type'],
  ['category', undefined, 'Select a category'],
  ['category', 'supplies', 'Select a category'],
  ['status', undefined, 'Select a status'],
  ['status', 1, 'Select a status'],
  ['amount', undefined, 'Enter an amount'],
  ['amount', NaN, 'Enter a valid amount'],
  ['amount', 0.009, 'Amount must be at least R$ 0,01'],
  ['transactionDate', '', 'Select a transaction date'],
] as const)('explains an invalid transaction %s (%j)', (field, value, message) => {
  const { error } = transactionSchema.safeParse({
    ...transaction,
    [field]: value,
  })

  expect(error?.issues[0]).toMatchObject({ path: [field], message })
})

test('accepts the minimum amount and keeps the description optional', () => {
  expect(transactionSchema.parse(transaction)).toEqual(transaction)
})
