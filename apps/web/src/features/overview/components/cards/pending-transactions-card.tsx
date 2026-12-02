'use client'

import { CircleAlert, Clock, LoaderCircle } from 'lucide-react'
import type { ComponentProps } from 'react'
import {
  MetricCard,
  MetricCardContent,
  MetricCardDescription,
  MetricCardHeader,
  MetricCardIcon,
  MetricCardLabel,
  MetricCardValue,
} from '@/components/metric-card/metric-card'
import { MetricCardSkeleton } from '@/components/metric-card/metric-card-skeleton'
import { cn } from '@/lib/utils'
import type { PendingTransactions } from '../../types'

interface PendingTransactionsCardProps extends ComponentProps<'div'> {
  data: PendingTransactions | undefined
  isLoading?: boolean
  isError?: boolean
}

export function PendingTransactionsCard({
  className,
  data: transactions,
  isLoading,
  isError,
  ...props
}: PendingTransactionsCardProps) {
  const isEmpty = !isLoading && !isError && !transactions

  return (
    <MetricCard className={cn('', className)} {...props}>
      <MetricCardHeader>
        <MetricCardLabel>Pending transactions</MetricCardLabel>
        <MetricCardIcon variant={isLoading ? 'loading' : 'warning'}>
          {isLoading ? <LoaderCircle className="animate-spin" /> : <Clock />}
        </MetricCardIcon>
      </MetricCardHeader>

      <MetricCardContent>
        {isLoading ? (
          <MetricCardSkeleton />
        ) : isError ? (
          <div className="px-5 py-3 flex items-center justify-center gap-2 bg-popover/80 rounded-md">
            <div className="size-7 flex items-center justify-center bg-danger/10 rounded-md">
              <CircleAlert className="size-3.5 text-danger" />
            </div>

            <p className="text-sm text-muted-foreground">
              Something went wrong
            </p>
          </div>
        ) : isEmpty ? (
          <div className="px-5 py-3 flex items-center justify-center gap-2 bg-popover/80 rounded-md">
            <div className="size-7 flex items-center justify-center bg-primary/10 rounded-md">
              <CircleAlert className="size-3.5 text-primary" />
            </div>

            <p className="text-sm text-muted-foreground">
              No pending transaction data available
            </p>
          </div>
        ) : (
          <>
            <MetricCardValue variant="warning">
              {transactions?.amount.toLocaleString('pt-BR', {
                style: 'currency',
                currency: 'BRL',
              })}
            </MetricCardValue>

            <MetricCardDescription>
              <span className="text-warning">
                {transactions?.count} transactions
              </span>{' '}
              awaiting settlement
            </MetricCardDescription>
          </>
        )}
      </MetricCardContent>
    </MetricCard>
  )
}
