'use client'

import { TrendingDown } from 'lucide-react'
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

interface ExpensesCardProps extends ComponentProps<'div'> {
  data: TransactionsAmount | undefined
  isLoading?: boolean
  isError?: boolean
  refetch: () => void
}

export function ExpensesCard({
  data: expenses,
  isLoading,
  isError,
  refetch,
  ...props
}: ExpensesCardProps) {
  return (
    <MetricCard {...props}>
      <MetricCardHeader>
        <MetricCardLabel>Total expenses</MetricCardLabel>

        {isError && <MetricCardRetry onRetry={refetch} />}

        <MetricCardIcon variant={isLoading ? 'loading' : 'danger'}>
          {isLoading ? <Spinner /> : <TrendingDown />}
        </MetricCardIcon>
      </MetricCardHeader>

      <MetricCardContent
        isLoading={isLoading}
        isError={isError}
        isEmpty={!expenses}
        emptyMessage="No expense data available"
      >
        <MetricCardValue variant="danger">
          {formatAmount(expenses?.amount, true)}
        </MetricCardValue>

        <MetricCardDescription>
          <MetricCardDiff value={expenses?.diffFromLastMonth} inverted />{' '}
          compared to last month
        </MetricCardDescription>
      </MetricCardContent>
    </MetricCard>
  )
}
