import { expect, it, vi } from 'vitest'
import { getTransactionAmountTotals } from '../../services/metrics/get-transaction-amount-totals.ts'
import { getTransactionsAmount } from '../../services/metrics/get-transactions-amount.ts'
import { getTransactionsBalance } from '../../services/metrics/get-transactions-balance.ts'

vi.mock('../../services/metrics/get-transaction-amount-totals.ts', () => ({
  getTransactionAmountTotals: vi.fn(),
}))

it('keeps the exact amount in cents above the safe integer limit', async () => {
  vi.mocked(getTransactionAmountTotals).mockResolvedValueOnce(
    new Map([
      [
        'INCOME',
        {
          type: 'INCOME',
          totalAmount: 9_007_199_254_740_993n,
          totalLastMonthAmount: 4_503_599_627_370_496n,
        },
      ],
    ]),
  )

  const result = await getTransactionsAmount('org-id', { type: 'INCOME' })

  expect(result).toEqual({
    amountInCents: 9_007_199_254_740_993n,
    diffFromLastMonth: 100,
  })
})

it('subtracts large totals exactly before calculating the balance variation', async () => {
  vi.mocked(getTransactionAmountTotals).mockResolvedValueOnce(
    new Map([
      [
        'INCOME',
        {
          type: 'INCOME',
          totalAmount: 9_007_199_254_740_995n,
          totalLastMonthAmount: 9_007_199_254_740_993n,
        },
      ],
      [
        'EXPENSE',
        {
          type: 'EXPENSE',
          totalAmount: 9_007_199_254_740_992n,
          totalLastMonthAmount: 9_007_199_254_740_992n,
        },
      ],
    ]),
  )

  const result = await getTransactionsBalance('org-id')

  expect(result).toEqual({
    amountInCents: 3n,
    diffFromLastMonth: 200,
  })
})
