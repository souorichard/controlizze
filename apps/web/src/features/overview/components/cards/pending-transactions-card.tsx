'use client'

import { Clock } from 'lucide-react'
import type { ComponentProps } from 'react'
import {
  MetricCard,
  MetricCardContent,
  MetricCardDescription,
  MetricCardHeader,
  MetricCardIcon,
  MetricCardLabel,
  MetricCardRetry,
  MetricCardValue,
} from '@/components/metric-card/metric-card'
import { Spinner } from '@/components/spinner'
import { formatAmount } from '@/utils/format-amount'
import type { PendingTransactions } from '../../types'

interface PendingTransactionsCardProps extends ComponentProps<'div'> {
  data: PendingTransactions | undefined
  isLoading?: boolean
  isError?: boolean
  refetch: () => void
}

export function PendingTransactionsCard({
  data: transactions,
  isLoading,
  isError,
  refetch,
  ...props
}: PendingTransactionsCardProps) {
  return (
    <MetricCard {...props}>
      <MetricCardHeader>
        <MetricCardLabel>Pending transactions</MetricCardLabel>

        {isError && <MetricCardRetry onRetry={refetch} />}

        <MetricCardIcon variant={isLoading ? 'loading' : 'warning'}>
          {isLoading ? <Spinner /> : <Clock />}
        </MetricCardIcon>
      </MetricCardHeader>

      <MetricCardContent
        isLoading={isLoading}
        isError={isError}
        isEmpty={!transactions}
        emptyMessage="No pending transaction data available"
      >
        <MetricCardValue variant="warning">
          {formatAmount(transactions?.amount, true)}
        </MetricCardValue>

        <MetricCardDescription>
          <span className="font-medium tracking-wide text-warning">
            {transactions?.count}{' '}
            {transactions?.count === 1 ? 'transaction' : 'transactions'}
          </span>{' '}
          awaiting settlement
        </MetricCardDescription>
      </MetricCardContent>
    </MetricCard>
  )
}
