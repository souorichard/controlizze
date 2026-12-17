export interface Category {
  id: string
  name: string
  slug: string
  color: string
  transactionsCount: number
  incomesCount: number
  expensesCount: number
  isLastUsed: boolean
  owner: {
    id: string
    name: string | null
    avatarUrl: string | null
  } | null
  createdAt: string
}
