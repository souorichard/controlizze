'use client'

import { useQuery } from '@tanstack/react-query'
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
} from '@/components/ui/metric-card'
import { useOrg } from '@/hooks/use-org'
import { getPendingTransactionsMetricsAction } from '../../actions'
import { AmountsCardSkeleton } from '../skeletons/amounts-card-skeleton'

interface PendingTransactionsCardProps extends ComponentProps<'div'> {}

export function PendingTransactionsCard({
  className,
  ...props
}: PendingTransactionsCardProps) {
  const org = useOrg()

  const {
    data: transactions,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['metrics', org, 'pending-transactions'],
    queryFn: () => getPendingTransactionsMetricsAction(),
  })

  const isEmpty = !isLoading && !isError && !transactions

  return (
    <MetricCard className={className} {...props}>
      <MetricCardHeader>
        <MetricCardLabel>Pending transactions</MetricCardLabel>
        <MetricCardIcon variant={isLoading ? 'loading' : 'warning'}>
          {isLoading ? <LoaderCircle className="animate-spin" /> : <Clock />}
        </MetricCardIcon>
      </MetricCardHeader>

      <MetricCardContent>
        {isLoading ? (
          <AmountsCardSkeleton />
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
