import { expect, test } from 'vitest'
import { recurrenceSchema } from './schemas'

const recurrence = {
  title: 'Rent',
  type: 'expense',
  category: '550e8400-e29b-41d4-a716-446655440000',
  amount: 0.01,
  status: 'active',
  frequency: 'monthly',
  interval: 1,
  startDate: '2026-12-04',
}

test.each([
  ['title', '', 'Enter a title'],
  ['description', false, 'Enter a valid description'],
  ['type', 'transfer', 'Select a type'],
  ['category', '', 'Select a category'],
  ['status', 'paid', 'Select a status'],
  ['frequency', undefined, 'Select a frequency'],
  ['frequency', 'hourly', 'Select a frequency'],
  ['amount', undefined, 'Enter an amount'],
  ['amount', 'ten', 'Enter a valid amount'],
  ['amount', 0, 'Amount must be at least R$ 0,01'],
  ['interval', undefined, 'Enter an interval'],
  ['interval', 'one', 'Interval must be a whole number'],
  ['interval', 1.5, 'Interval must be a whole number'],
  ['interval', 0, 'Interval must be at least 1'],
  ['startDate', '', 'Select a start date'],
  ['endDate', null, 'Select a valid end date'],
] as const)('explains an invalid recurrence %s (%j)', (field, value, message) => {
  const { error } = recurrenceSchema.safeParse({
    ...recurrence,
    [field]: value,
  })

  expect(error?.issues[0]).toMatchObject({ path: [field], message })
})

test('accepts the minimum amount and interval and keeps optional fields optional', () => {
  expect(recurrenceSchema.parse(recurrence)).toEqual(recurrence)
})
