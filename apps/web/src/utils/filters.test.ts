import { ReadonlyURLSearchParams } from 'next/navigation'
import { expect, test } from 'vitest'
import {
  getCategoryFilters,
  getRecurrenceFilters,
  getTransactionFilters,
} from '@/utils/filters'

test('uses the existing pagination defaults when filters are absent', () => {
  expect(getTransactionFilters(new ReadonlyURLSearchParams())).toStrictEqual({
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

  expect(getTransactionFilters(params)).toStrictEqual(
    Object.fromEntries(params),
  )
})

test('normalizes supported values from URLs with different capitalization', () => {
  const filters = getTransactionFilters(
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
  const filters = getTransactionFilters(
    new ReadonlyURLSearchParams({ type: 'transfer', status: 'canceled' }),
  )

  expect(filters).toStrictEqual({
    page: '1',
    perPage: '10',
    status: 'canceled',
  })
})

test('keeps a valid type when the status is unsupported', () => {
  const filters = getTransactionFilters(
    new ReadonlyURLSearchParams({ type: 'income', status: 'completed' }),
  )

  expect(filters).toStrictEqual({ page: '1', perPage: '10', type: 'income' })
})

test('treats the all selector and empty enums as absent filters', () => {
  for (const value of ['', 'all']) {
    expect(
      getTransactionFilters(
        new ReadonlyURLSearchParams({
          type: value,
          status: value,
          title: 'Rent',
        }),
      ),
    ).toStrictEqual({ page: '1', perPage: '10', title: 'Rent' })
  }
})

test.each([
  { domain: 'transactions', getFilters: getTransactionFilters, status: 'paid' },
  { domain: 'recurrences', getFilters: getRecurrenceFilters, status: 'active' },
])('reads normalized URL titles for $domain without changing other filters', ({
  getFilters,
  status,
}) => {
  const filters = { page: '2', perPage: '20', status, category: 'office' }
  for (const [input, title] of [
    ['  Office  supplies  ', 'Office  supplies'],
    ['all', 'all'],
    ['abc', 'abc'],
  ]) {
    expect(
      getFilters(new ReadonlyURLSearchParams({ ...filters, title: input })),
    ).toEqual({ ...filters, title })
  }

  for (const title of ['', '  ', ' ab ']) {
    expect(
      getFilters(new ReadonlyURLSearchParams({ ...filters, title })),
    ).toEqual(filters)
  }
})

test('normalizes category filters from the URL while preserving internal spaces', () => {
  expect(
    getCategoryFilters(
      new ReadonlyURLSearchParams({ name: '  Office  supplies  ', page: '2' }),
    ),
  ).toEqual({ name: 'Office  supplies', page: '2', perPage: '12' })
})

test.each([
  '',
  '   ',
  ' a ',
])('omits an invalid or empty category URL filter %j', (name) => {
  expect(getCategoryFilters(new ReadonlyURLSearchParams({ name }))).toEqual({
    page: '1',
    perPage: '12',
  })
})
