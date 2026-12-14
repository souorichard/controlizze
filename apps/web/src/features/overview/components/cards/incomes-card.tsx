'use client'

import { TrendingUp } from 'lucide-react'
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
import type { TransactionsAmount } from '../../types'

interface IncomesCardProps extends ComponentProps<'div'> {
  data: TransactionsAmount | undefined
  isLoading?: boolean
  isError?: boolean
  refetch: () => void
}

export function IncomesCard({
  data: incomes,
  isLoading,
  isError,
  refetch,
  ...props
}: IncomesCardProps) {
  return (
    <MetricCard {...props}>
      <MetricCardHeader>
        <MetricCardLabel>Total incomes</MetricCardLabel>

        {isError && <MetricCardRetry onRetry={refetch} />}

        <MetricCardIcon variant={isLoading ? 'loading' : 'success'}>
          {isLoading ? <Spinner /> : <TrendingUp />}
        </MetricCardIcon>
      </MetricCardHeader>

      <MetricCardContent
        isLoading={isLoading}
        isError={isError}
        isEmpty={!incomes}
        emptyMessage="No income data available"
      >
        <MetricCardValue variant="success">
          {formatAmount(incomes?.amount, true)}
        </MetricCardValue>

        <MetricCardDescription>
          <MetricCardDiff value={incomes?.diffFromLastMonth} /> compared to last
          month
        </MetricCardDescription>
      </MetricCardContent>
    </MetricCard>
  )
}
