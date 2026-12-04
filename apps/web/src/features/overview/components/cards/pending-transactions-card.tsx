'use client'

import { CircleAlert, Clock, RefreshCw } from 'lucide-react'
import type { ComponentProps } from 'react'
import {
  ContentState,
  ContentStateContent,
  ContentStateIcon,
  ContentStateMessage,
} from '@/components/content-state'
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
import { Spinner } from '@/components/spinner'
import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import type { PendingTransactions } from '../../types'

interface PendingTransactionsCardProps extends ComponentProps<'div'> {
  data: PendingTransactions | undefined
  isLoading?: boolean
  isError?: boolean
  refetch: () => void
}

export function PendingTransactionsCard({
  className,
  data: transactions,
  isLoading,
  isError,
  refetch,
  ...props
}: PendingTransactionsCardProps) {
  const isEmpty = !isLoading && !isError && !transactions

  return (
    <MetricCard className={cn('', className)} {...props}>
      <MetricCardHeader>
        <MetricCardLabel>Pending transactions</MetricCardLabel>

        {isError && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-7 text-muted-foreground"
                onClick={() => refetch()}
                aria-label="Try again"
              >
                <RefreshCw className="size-3.5" />
              </Button>
            </TooltipTrigger>

            <TooltipContent>Try again</TooltipContent>
          </Tooltip>
        )}

        <MetricCardIcon variant={isLoading ? 'loading' : 'warning'}>
          {isLoading ? <Spinner /> : <Clock />}
        </MetricCardIcon>
      </MetricCardHeader>

      <MetricCardContent>
        {isLoading ? (
          <MetricCardSkeleton />
        ) : isError ? (
          <ContentState>
            <ContentStateContent>
              <ContentStateIcon variant="danger">
                <CircleAlert />
              </ContentStateIcon>

              <ContentStateMessage>Something went wrong</ContentStateMessage>
            </ContentStateContent>
          </ContentState>
        ) : isEmpty ? (
          <ContentState>
            <ContentStateContent>
              <ContentStateIcon>
                <CircleAlert />
              </ContentStateIcon>

              <ContentStateMessage>
                No pending transaction data available
              </ContentStateMessage>
            </ContentStateContent>
          </ContentState>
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
