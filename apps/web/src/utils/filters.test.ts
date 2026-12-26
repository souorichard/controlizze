import { ReadonlyURLSearchParams } from 'next/navigation'
import { expect, test } from 'vitest'
import {
  getCategoryFilters,
  getRecurrenceFilters,
  getTransactionFilters,
  hasActiveListFilters,
} from '@/utils/filters'

test.each([
  { domain: 'Transactions', getFilters: getTransactionFilters, perPage: '10' },
  { domain: 'Recurrences', getFilters: getRecurrenceFilters, perPage: '10' },
  { domain: 'Categories', getFilters: getCategoryFilters, perPage: '12' },
])('uses the $domain pagination defaults', ({ getFilters, perPage }) => {
  expect(getFilters(new ReadonlyURLSearchParams())).toStrictEqual({
    page: '1',
    perPage,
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

test.each([
  '',
  ' ',
  '0',
  '-1',
  '1.5',
  'not-a-number',
  'Infinity',
  '9007199254740992',
])('uses the Category defaults for invalid pagination %j', (value) => {
  const params = new ReadonlyURLSearchParams({ page: value, perPage: value })
  expect(getCategoryFilters(params)).toEqual({ page: '1', perPage: '12' })
})

test('normalizes Category pagination within the API limits and leaves other modules unchanged', () => {
  const params = new ReadonlyURLSearchParams({
    page: '02',
    perPage: '5e1',
    name: '  all  ',
  })
  expect(getCategoryFilters(params)).toEqual({
    page: '2',
    perPage: '50',
    name: 'all',
  })
  for (const getFilters of [getTransactionFilters, getRecurrenceFilters]) {
    expect(getFilters(params)).toEqual({ page: '02', perPage: '5e1' })
  }

  const largePage = '9007199254740991'
  expect(
    getCategoryFilters(
      new ReadonlyURLSearchParams({ page: largePage, perPage: '51' }),
    ),
  ).toEqual({ page: largePage, perPage: '12' })
})

test.each([
  'title=all',
  'type=EXPENSE',
  'category=all',
  'category=deleted',
  'status=paid',
  'startDate=2026-12-01',
  'endDate=2026-12-31',
])('counts %s as a Transaction filter on its own', (query) => {
  expect(
    hasActiveListFilters(
      getTransactionFilters(new ReadonlyURLSearchParams(query)),
    ),
  ).toBe(true)
})

test.each([
  'title=all',
  'type=INCOME',
  'category=all',
  'category=deleted',
  'status=paused',
  'frequency=monthly',
])('counts %s as a Recurrence filter on its own', (query) => {
  expect(
    hasActiveListFilters(
      getRecurrenceFilters(new ReadonlyURLSearchParams(query)),
    ),
  ).toBe(true)
})

test('uses the applied Category name, including a literal all search', () => {
  expect(
    hasActiveListFilters(
      getCategoryFilters(new ReadonlyURLSearchParams('name=+all+')),
    ),
  ).toBe(true)
})

test('ignores pagination, invalid text and default selections discarded by the parsers', () => {
  const params = new ReadonlyURLSearchParams(
    'page=2&perPage=20&name=ab&title=ab&type=all&status=all&frequency=all',
  )
  for (const getFilters of [
    getTransactionFilters,
    getRecurrenceFilters,
    getCategoryFilters,
  ]) {
    expect(hasActiveListFilters(getFilters(params))).toBe(false)
  }
})

test('ignores dates in Recurrences and passes invalid Transaction dates through to validation', () => {
  const params = new ReadonlyURLSearchParams('startDate=all&endDate=2026-12-31')
  expect(hasActiveListFilters(getRecurrenceFilters(params))).toBe(false)
  expect(getTransactionFilters(params)).toMatchObject({ startDate: 'all' })
  expect(hasActiveListFilters(getTransactionFilters(params))).toBe(true)
})
