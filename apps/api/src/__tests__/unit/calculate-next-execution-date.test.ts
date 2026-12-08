import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  calculateExecutionDateOnOrAfter,
  calculateNextExecutionDate,
  parseRecurrenceDateInput,
} from '../../services/recurrences/calculate-next-execution-date.ts'

beforeEach(() => {
  vi.stubEnv('TZ', 'UTC')
})

afterEach(() => {
  vi.unstubAllEnvs()
})

it.each([
  ['2024-02-29', '2024-02-29T03:00:00.000Z'],
  ['2026-07-15T09:00', '2026-07-15T12:00:00.000Z'],
  ['2026-07-15T09:00:00.123-0300', '2026-07-15T12:00:00.123Z'],
  ['2026-07-15T09:00:00+02:00', '2026-07-15T07:00:00.000Z'],
  ['2026-07-15T09:00:00Z', '2026-07-15T09:00:00.000Z'],
  ['2018-11-04T00:30', '2018-11-04T03:30:00.000Z'],
  ['2019-02-16T23:30', '2019-02-17T01:30:00.000Z'],
] as const)('parses the valid recurrence date %s', (input, expected) => {
  expect(parseRecurrenceDateInput(input)?.toISOString()).toBe(expected)
})

it.each([
  '2026-02-29',
  '2026-02-31T09:00:00-03:00',
  '2026-04-31T09:00:00Z',
  '2026-07-15T24:00',
  '2026-07-15T09:00:00+24:00',
  '2026-07-15T09:00:00+03:60',
])('rejects invalid recurrence date %s without normalizing it', (input) => {
  expect(parseRecurrenceDateInput(input)).toBeUndefined()
})

it.each([
  ['daily', 2, '2026-01-17T15:00:00.000Z'],
  ['weekly', 2, '2026-01-29T15:00:00.000Z'],
  ['monthly', 2, '2026-03-15T15:00:00.000Z'],
  ['yearly', 2, '2028-01-15T15:00:00.000Z'],
] as const)('adds %s intervals to the supplied date', (frequency, interval, expected) => {
  const result = calculateNextExecutionDate({
    date: new Date('2026-01-15T15:00:00.000Z'),
    frequency,
    interval,
  })

  expect(result.toISOString()).toBe(expected)
})

it('restores the original monthly day after a shorter month', () => {
  const startDate = new Date('2026-01-31T15:00:00.000Z')
  const schedule = { startDate, frequency: 'monthly', interval: 1 } as const
  const february = calculateNextExecutionDate({ ...schedule, date: startDate })
  const march = calculateNextExecutionDate({ ...schedule, date: february })

  expect(february.toISOString()).toBe('2026-02-28T15:00:00.000Z')
  expect(march.toISOString()).toBe('2026-03-31T15:00:00.000Z')
})

it('uses February 28 in a non-leap year and restores February 29 in a leap year', () => {
  const startDate = new Date('2024-02-29T15:00:00.000Z')
  const schedule = { startDate, frequency: 'yearly', interval: 1 } as const
  let occurrence = startDate

  for (const expected of [
    '2025-02-28T15:00:00.000Z',
    '2026-02-28T15:00:00.000Z',
    '2027-02-28T15:00:00.000Z',
    '2028-02-29T15:00:00.000Z',
  ]) {
    occurrence = calculateNextExecutionDate({ ...schedule, date: occurrence })
    expect(occurrence.toISOString()).toBe(expected)
  }
})

it.each([
  'UTC',
  'America/Sao_Paulo',
  'Pacific/Auckland',
])('uses the São Paulo calendar with process timezone %s', (timezone) => {
  vi.stubEnv('TZ', timezone)
  const result = calculateNextExecutionDate({
    date: new Date('2018-11-03T15:00:00.000Z'),
    frequency: 'daily',
    interval: 1,
  })

  expect(result.toISOString()).toBe('2018-11-04T14:00:00.000Z')
})

it('moves a nonexistent local time through the DST gap and restores the anchored time', () => {
  const startDate = new Date('2018-11-03T03:30:00.123Z')
  const schedule = { startDate, frequency: 'daily', interval: 1 } as const
  const shifted = calculateNextExecutionDate({ ...schedule, date: startDate })
  const following = calculateNextExecutionDate({ ...schedule, date: shifted })

  expect(shifted.toISOString()).toBe('2018-11-04T03:30:00.123Z')
  expect(following.toISOString()).toBe('2018-11-05T02:30:00.123Z')
})

it('uses the earlier instant when a local time repeats', () => {
  const result = calculateNextExecutionDate({
    date: new Date('2019-02-16T01:30:00.000Z'),
    frequency: 'daily',
    interval: 1,
  })

  expect(result.toISOString()).toBe('2019-02-17T01:30:00.000Z')
})

it.each([0, -1, 1.5])('rejects a daily interval of %s', (interval) => {
  expect(() =>
    calculateNextExecutionDate({
      date: new Date('2026-01-15T15:00:00.000Z'),
      frequency: 'daily',
      interval,
    }),
  ).toThrow(RangeError)
})

it.each([
  [
    'daily',
    3,
    '2026-01-01T15:00:00.000Z',
    '2026-01-04T15:00:00.001Z',
    '2026-01-07T15:00:00.000Z',
  ],
  [
    'weekly',
    2,
    '2026-01-01T15:00:00.000Z',
    '2026-02-01T15:00:00.000Z',
    '2026-02-12T15:00:00.000Z',
  ],
  [
    'monthly',
    1,
    '2026-01-31T15:00:00.000Z',
    '2026-02-28T15:00:00.000Z',
    '2026-02-28T15:00:00.000Z',
  ],
  [
    'yearly',
    1,
    '2024-02-29T15:00:00.000Z',
    '2028-01-01T15:00:00.000Z',
    '2028-02-29T15:00:00.000Z',
  ],
] as const)('finds the first %s occurrence on or after a reference', (frequency, interval, start, reference, expected) => {
  const result = calculateExecutionDateOnOrAfter(
    { startDate: new Date(start), frequency, interval },
    new Date(reference),
  )

  expect(result.toISOString()).toBe(expected)
})
