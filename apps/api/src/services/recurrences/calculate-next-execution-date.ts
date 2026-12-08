import type { frequencyEnum } from '../../db/schema/enums.ts'

const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000
const RECURRENCE_DATE_PATTERN =
  /^((?:[+-]\d{6}|\d{4})-(\d{2})-(\d{2}))(?:[Tt ]((?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?)([Zz]|[+-](?:[01]\d|2[0-3]):?[0-5]\d)?)?$/
const civilFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Sao_Paulo',
  calendar: 'iso8601',
  numberingSystem: 'latn',
  era: 'short',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
})

type Frequency = (typeof frequencyEnum.enumValues)[number]

type RecurrenceSchedule = {
  startDate: Date
  frequency: Frequency
  interval: number
}

function toCivilDate(instant: Date) {
  const parts = Object.fromEntries(
    civilFormatter
      .formatToParts(instant)
      .map(({ type, value }) => [type, value]),
  )
  const year = Number(parts.year)
  const civil = new Date(0)
  civil.setUTCFullYear(
    parts.era === 'BC' ? 1 - year : year,
    Number(parts.month) - 1,
    Number(parts.day),
  )
  civil.setUTCHours(
    Number(parts.hour),
    Number(parts.minute),
    Number(parts.second),
    instant.getUTCMilliseconds(),
  )
  return civil
}

function toInstant(civil: Date) {
  const timestamp = civil.getTime()
  const before = new Date(timestamp - DAY_IN_MILLISECONDS)
  const after = new Date(timestamp + DAY_IN_MILLISECONDS)
  const beforeOffset = toCivilDate(before).getTime() - before.getTime()
  const afterOffset = toCivilDate(after).getTime() - after.getTime()
  if (beforeOffset === afterOffset) return new Date(timestamp - beforeOffset)

  // Use the earlier instant in an overlap and move forward by the gap otherwise.
  const earlier = new Date(timestamp - Math.max(beforeOffset, afterOffset))
  return toCivilDate(earlier).getTime() === timestamp
    ? earlier
    : new Date(timestamp - Math.min(beforeOffset, afterOffset))
}

export function parseRecurrenceDateInput(value: string) {
  const match = RECURRENCE_DATE_PATTERN.exec(value)
  if (!match || match[0] !== value) return

  const [, date, month, day, time = '00:00', offset] = match
  const civil = new Date(`${date}T${time}Z`)
  if (
    civil.getUTCMonth() + 1 !== Number(month) ||
    civil.getUTCDate() !== Number(day)
  ) {
    return
  }

  if (offset) {
    const instant = new Date(`${date}T${time}${offset}`)
    return Number.isFinite(instant.getTime()) ? instant : undefined
  }

  try {
    return toInstant(civil)
  } catch (error) {
    if (error instanceof RangeError) return
    throw error
  }
}

function shiftOccurrence(
  civil: Date,
  anchor: Date,
  frequency: Frequency,
  steps: number,
) {
  const next = new Date(civil)
  next.setUTCHours(
    anchor.getUTCHours(),
    anchor.getUTCMinutes(),
    anchor.getUTCSeconds(),
    anchor.getUTCMilliseconds(),
  )

  if (frequency === 'daily' || frequency === 'weekly') {
    next.setUTCDate(
      next.getUTCDate() + steps * (frequency === 'weekly' ? 7 : 1),
    )
  } else {
    next.setUTCDate(1)
    if (frequency === 'monthly') {
      next.setUTCMonth(next.getUTCMonth() + steps)
    } else {
      next.setUTCFullYear(next.getUTCFullYear() + steps, anchor.getUTCMonth())
    }

    const lastDay = new Date(next)
    lastDay.setUTCMonth(next.getUTCMonth() + 1, 0)
    next.setUTCDate(Math.min(anchor.getUTCDate(), lastDay.getUTCDate()))
  }

  return toInstant(next)
}

function validateInterval(interval: number) {
  if (!Number.isSafeInteger(interval) || interval <= 0) {
    throw new RangeError('Recurrence interval must be a positive integer')
  }
}

export function calculateNextExecutionDate({
  date,
  startDate = date,
  frequency,
  interval,
}: Omit<RecurrenceSchedule, 'startDate'> & { date: Date; startDate?: Date }) {
  validateInterval(interval)
  return shiftOccurrence(
    toCivilDate(date),
    toCivilDate(startDate),
    frequency,
    interval,
  )
}

export function calculateExecutionDateOnOrAfter(
  { startDate, frequency, interval }: RecurrenceSchedule,
  referenceDate: Date,
) {
  validateInterval(interval)
  if (referenceDate <= startDate) return startDate

  const anchor = toCivilDate(startDate)
  const reference = toCivilDate(referenceDate)
  const years = reference.getUTCFullYear() - anchor.getUTCFullYear()
  const months = years * 12 + reference.getUTCMonth() - anchor.getUTCMonth()
  const days =
    Math.floor(reference.getTime() / DAY_IN_MILLISECONDS) -
    Math.floor(anchor.getTime() / DAY_IN_MILLISECONDS)
  const elapsed = {
    daily: days,
    weekly: days / 7,
    monthly: months,
    yearly: years,
  }
  const steps =
    Math.max(0, Math.floor(elapsed[frequency] / interval)) * interval
  const occurrence =
    steps === 0 ? startDate : shiftOccurrence(anchor, anchor, frequency, steps)

  return occurrence >= referenceDate
    ? occurrence
    : shiftOccurrence(anchor, anchor, frequency, steps + interval)
}
