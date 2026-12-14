'use client'

import { Wallet } from 'lucide-react'
import type { ComponentProps } from 'react'
import {
  MetricCard,
  MetricCardContent,
  MetricCardDescription,
  MetricCardDiff,
  MetricCardHeader,
  MetricCardIcon,
  MetricCardLabel,
  MetricCardRetry,
  MetricCardValue,
} from '@/components/metric-card/metric-card'
import { Spinner } from '@/components/spinner'
import { formatAmount } from '@/utils/format-amount'
import type { TransactionsBalanceAmount } from '../../types'

interface BalanceCardProps extends ComponentProps<'div'> {
  data: TransactionsBalanceAmount | undefined
  isLoading?: boolean
  isError?: boolean
  refetch: () => void
}

export function BalanceCard({
  className,
  data: balance,
  isLoading,
  isError,
  refetch,
  ...props
}: BalanceCardProps) {
  return (
    <MetricCard className={className} {...props}>
      <MetricCardHeader>
        <MetricCardLabel>Net balance</MetricCardLabel>

        {isError && <MetricCardRetry onRetry={refetch} />}

        <MetricCardIcon variant={isLoading ? 'loading' : 'default'}>
          {isLoading ? <Spinner /> : <Wallet />}
        </MetricCardIcon>
      </MetricCardHeader>

      <MetricCardContent
        isLoading={isLoading}
        isError={isError}
        isEmpty={!balance}
        emptyMessage="No balance data available"
      >
        <MetricCardValue>{formatAmount(balance?.amount, true)}</MetricCardValue>

        <MetricCardDescription>
          <MetricCardDiff value={balance?.diffFromLastMonth} /> compared to last
          month
        </MetricCardDescription>
      </MetricCardContent>
    </MetricCard>
  )
}
