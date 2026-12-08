import type {
  RecurrenceFrequency,
  RecurrenceStatus,
  RecurrenceType,
} from './recurrence'

interface BaseRecurrenceFilters {
  title?: string
  type?: RecurrenceType
  status?: RecurrenceStatus
  frequency?: RecurrenceFrequency
}

export interface RecurrenceFilters extends BaseRecurrenceFilters {
  page?: string
  perPage?: string
  category?: string
}

export interface HttpRecurrenceFilters extends BaseRecurrenceFilters {
  page?: number
  perPage?: number
  categorySlug?: string
}
