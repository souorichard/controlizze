export const METRICS_TIME_ZONE = 'America/Sao_Paulo'

const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000
const monthFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: METRICS_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
})

function getMonthIndex(instant: Date | number) {
  const { year, month } = Object.fromEntries(
    monthFormatter
      .formatToParts(instant)
      .map(({ type, value }) => [type, value]),
  )

  return Number(year) * 12 + Number(month) - 1
}

function getMonthStart(monthIndex: number) {
  const utcMidnight = new Date(0)
  utcMidnight.setUTCFullYear(Math.floor(monthIndex / 12), monthIndex % 12, 1)

  let before = utcMidnight.getTime() - DAY_IN_MILLISECONDS
  let after = utcMidnight.getTime() + DAY_IN_MILLISECONDS

  // Find the first instant in the month even when an offset change skips midnight.
  while (after - before > 1) {
    const middle = Math.floor((before + after) / 2)

    if (getMonthIndex(middle) < monthIndex) before = middle
    else after = middle
  }

  return new Date(after)
}

export function getMetricsMonthPeriod(
  monthCount: number,
  referenceDate = new Date(),
) {
  const currentMonth = getMonthIndex(referenceDate)

  const months = Array.from({ length: monthCount }, (_, index) => {
    const monthIndex = currentMonth - (monthCount - 1) + index
    const year = String(Math.floor(monthIndex / 12)).padStart(4, '0')
    const month = String((monthIndex % 12) + 1).padStart(2, '0')

    return { key: `${year}-${month}`, start: getMonthStart(monthIndex) }
  })

  return {
    start: months[0].start,
    endExclusive: getMonthStart(currentMonth + 1),
    months,
  }
}
