export type TransactionType = 'income' | 'expense'

export type TransactionStatus = 'pending' | 'paid' | 'canceled'

export interface Transaction {
  id: string
  title: string
  description: string | null
  type: TransactionType
  category: {
    id: string
    name: string
    color: string
  } | null
  amount: number
  status: TransactionStatus
  transactionDate: string
  owner: {
    id: string
    name: string | null
    avatarUrl: string | null
  }
  createdAt: string
}
