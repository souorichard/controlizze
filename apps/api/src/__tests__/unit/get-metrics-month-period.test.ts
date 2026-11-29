import { afterEach, expect, it, vi } from 'vitest'
import { getMetricsMonthPeriod } from '../../services/metrics/get-metrics-month-period.ts'

afterEach(() => {
  vi.unstubAllEnvs()
})

it('keeps December and January in chronological order across the year boundary', () => {
  const period = getMetricsMonthPeriod(2, new Date('2026-01-01T03:00:00.000Z'))

  expect(period).toEqual({
    start: new Date('2025-12-01T03:00:00.000Z'),
    endExclusive: new Date('2026-02-01T03:00:00.000Z'),
    months: [
      { key: '2025-12', start: new Date('2025-12-01T03:00:00.000Z') },
      { key: '2026-01', start: new Date('2026-01-01T03:00:00.000Z') },
    ],
  })
})

it('keeps the January boundary when a host timezone changes offset on the same day', () => {
  vi.stubEnv('TZ', 'Africa/Sao_Tome')
  const period = getMetricsMonthPeriod(1, new Date('2019-01-15T15:00:00.000Z'))

  expect(period).toEqual({
    start: new Date('2019-01-01T02:00:00.000Z'),
    endExclusive: new Date('2019-02-01T02:00:00.000Z'),
    months: [{ key: '2019-01', start: new Date('2019-01-01T02:00:00.000Z') }],
  })
})

it('starts the month at the first available local instant when midnight is skipped', () => {
  const period = getMetricsMonthPeriod(1, new Date('1950-12-15T12:00:00.000Z'))

  expect(period.start).toEqual(new Date('1950-12-01T03:00:00.000Z'))
  expect(period.months[0].key).toBe('1950-12')
})
