import { ReadonlyURLSearchParams } from 'next/navigation'
import { expect, test } from 'vitest'
import { getTransactionsFilter } from '@/utils/filters'

test('uses the existing pagination defaults when filters are absent', () => {
  expect(getTransactionsFilter(new ReadonlyURLSearchParams())).toStrictEqual({
    page: '1',
    perPage: '10',
  })
})

test('preserves supported filters and other query values', () => {
  const params = new ReadonlyURLSearchParams({
    page: '2',
    perPage: '20',
    title: 'Office supplies',
    type: 'expense',
    status: 'paid',
    category: 'office',
    startDate: '2026-11-01',
    endDate: '2026-11-30',
  })

  expect(getTransactionsFilter(params)).toStrictEqual(
    Object.fromEntries(params),
  )
})

test('normalizes supported values from URLs with different capitalization', () => {
  const filters = getTransactionsFilter(
    new ReadonlyURLSearchParams({ type: 'INCOME', status: 'Pending' }),
  )

  expect(filters).toStrictEqual({
    page: '1',
    perPage: '10',
    type: 'income',
    status: 'pending',
  })
})

test('keeps a valid status when the type is unsupported', () => {
  const filters = getTransactionsFilter(
    new ReadonlyURLSearchParams({ type: 'transfer', status: 'canceled' }),
  )

  expect(filters).toStrictEqual({
    page: '1',
    perPage: '10',
    status: 'canceled',
  })
})

test('keeps a valid type when the status is unsupported', () => {
  const filters = getTransactionsFilter(
    new ReadonlyURLSearchParams({ type: 'income', status: 'completed' }),
  )

  expect(filters).toStrictEqual({ page: '1', perPage: '10', type: 'income' })
})

test('treats the all selector and empty enums as absent filters', () => {
  for (const value of ['', 'all']) {
    expect(
      getTransactionsFilter(
        new ReadonlyURLSearchParams({
          type: value,
          status: value,
          title: 'Rent',
        }),
      ),
    ).toStrictEqual({ page: '1', perPage: '10', title: 'Rent' })
  }
})
