import type { TransactionStatus, TransactionType } from './transaction'

interface BaseTransactionFilters {
  title?: string
  type?: TransactionType
  status?: TransactionStatus
  startDate?: string
  endDate?: string
}

export interface TransactionFilters extends BaseTransactionFilters {
  page?: string
  perPage?: string
  category?: string
}

export interface HttpTransactionFilters extends BaseTransactionFilters {
  page?: number
  perPage?: number
  categorySlug?: string
}
