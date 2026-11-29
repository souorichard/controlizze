import { expect, it, vi } from 'vitest'
import { db } from '../../db/index.ts'
import { getMonthlyBalance } from '../../services/metrics/get-monthly-balance.ts'

vi.mock('../../db/index.ts', () => ({
  db: { execute: vi.fn() },
}))

it('preserves one-cent differences between opening and monthly totals above the safe integer limit', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-07-15T15:00:00.000Z'))

  try {
    vi.mocked(db.execute).mockResolvedValueOnce({
      rows: [
        {
          opening_balance: '9007199254740993',
          month: '2026-06',
          incomes: '0',
          expenses: '9007199254740992',
        },
        {
          opening_balance: '9007199254740993',
          month: '2026-07',
          incomes: '9007199254740993',
          expenses: '9007199254740992',
        },
      ],
    })

    const balances = await getMonthlyBalance('org-id', 2)

    expect(balances).toEqual([
      { date: new Date('2026-06-01T03:00:00.000Z'), balanceInCents: 1n },
      { date: new Date('2026-07-01T03:00:00.000Z'), balanceInCents: 2n },
    ])
  } finally {
    vi.useRealTimers()
  }
})
