'use client'

import { CircleAlert, RefreshCw, TrendingDown } from 'lucide-react'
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
import type { TransactionsAmount } from '../../types'

interface ExpensesCardProps extends ComponentProps<'div'> {
  data: TransactionsAmount | undefined
  isLoading?: boolean
  isError?: boolean
  refetch: () => void
}

export function ExpensesCard({
  className,
  data: expenses,
  isLoading,
  isError,
  refetch,
  ...props
}: ExpensesCardProps) {
  const isEmpty = !isLoading && !isError && !expenses

  const diff = expenses?.diffFromLastMonth

  const diffVariant =
    diff == null || diff === 0 ? 'default' : diff < 0 ? 'success' : 'danger'

  const formattedDiff =
    diff == null
      ? '--%'
      : `${diff > 0 ? '+' : ''}${diff.toLocaleString('pt-BR', {
          maximumFractionDigits: 1,
        })}%`

  return (
    <MetricCard className={cn('', className)} {...props}>
      <MetricCardHeader>
        <MetricCardLabel>Total expenses</MetricCardLabel>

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

        <MetricCardIcon variant={isLoading ? 'loading' : 'danger'}>
          {isLoading ? <Spinner /> : <TrendingDown />}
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
                No expense data available
              </ContentStateMessage>
            </ContentStateContent>
          </ContentState>
        ) : (
          <>
            <MetricCardValue variant="danger">
              {expenses?.amount.toLocaleString('pt-BR', {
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
