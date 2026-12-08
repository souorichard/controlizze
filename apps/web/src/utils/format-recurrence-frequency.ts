import type { RecurrenceFrequency } from '@/interfaces/recurrence'

const frequencyUnits = {
  daily: 'day',
  weekly: 'week',
  monthly: 'month',
  yearly: 'year',
} satisfies Record<RecurrenceFrequency, string>

export function formatRecurrenceFrequency(
  frequency: RecurrenceFrequency,
  interval: number,
) {
  const unit = frequencyUnits[frequency]

  return interval === 1 ? `Every ${unit}` : `Every ${interval} ${unit}s`
}
