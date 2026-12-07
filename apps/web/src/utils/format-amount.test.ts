import { expect, test } from 'vitest'
import { formatAmount } from '@/utils/format-amount'

test('defaults to zero without the currency symbol', () => {
  expect(formatAmount()).toBe('0,00')
  expect(formatAmount(42)).toBe('42,00')
  expect(formatAmount(undefined, true)).toBe('R$\u00a00,00')
})

test.each([
  [0, '0,00', 'R$\u00a00,00'],
  [42, '42,00', 'R$\u00a042,00'],
  [-42, '-42,00', '-R$\u00a042,00'],
  [12.3, '12,30', 'R$\u00a012,30'],
  [12.344, '12,34', 'R$\u00a012,34'],
  [12.345, '12,35', 'R$\u00a012,35'],
  [-12.345, '-12,35', '-R$\u00a012,35'],
  [1234567.89, '1.234.567,89', 'R$\u00a01.234.567,89'],
])('formats %s with and without the BRL symbol', (amount, decimal, currency) => {
  expect(formatAmount(amount, false)).toBe(decimal)
  expect(formatAmount(amount, true)).toBe(currency)
})
