'use client'

import { CircleAlert, RefreshCw, Wallet } from 'lucide-react'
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
  const isEmpty = !isLoading && !isError && !balance

  const diff = balance?.diffFromLastMonth

  const diffVariant =
    diff == null || diff === 0 ? 'default' : diff > 0 ? 'success' : 'danger'

  const formattedDiff =
    diff == null
      ? '--%'
      : `${diff > 0 ? '+' : ''}${diff.toLocaleString('pt-BR', {
          maximumFractionDigits: 1,
        })}%`

  return (
    <MetricCard className={cn('', className)} {...props}>
      <MetricCardHeader>
        <MetricCardLabel>Net balance</MetricCardLabel>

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

        <MetricCardIcon variant={isLoading ? 'loading' : 'default'}>
          {isLoading ? <Spinner /> : <Wallet />}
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
                No balance data available
              </ContentStateMessage>
            </ContentStateContent>
          </ContentState>
        ) : (
          <>
            <MetricCardValue>
              {balance?.amount.toLocaleString('pt-BR', {
                style: 'currency',
                currency: 'BRL',
              })}
            </MetricCardValue>

            <MetricCardDescription>
              <span
                className={cn(
                  'font-medium tracking-wide',
                  diffVariant === 'success' && 'text-success',
                  diffVariant === 'danger' && 'text-destructive',
                  diffVariant === 'default' && 'text-muted-foreground',
                )}
              >
                {formattedDiff}
              </span>{' '}
              compared to last month
            </MetricCardDescription>
          </>
        )}
      </MetricCardContent>
    </MetricCard>
  )
}
