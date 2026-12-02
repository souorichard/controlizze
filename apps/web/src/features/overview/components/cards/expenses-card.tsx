'use client'

import { CircleAlert, LoaderCircle, TrendingDown } from 'lucide-react'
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
import type { TransactionsAmount } from '../../types'

interface ExpensesCardProps extends ComponentProps<'div'> {
  data: TransactionsAmount | undefined
  isLoading?: boolean
  isError?: boolean
}

export function ExpensesCard({
  className,
  data: expenses,
  isLoading,
  isError,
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
        <MetricCardIcon variant={isLoading ? 'loading' : 'danger'}>
          {isLoading ? (
            <LoaderCircle className="animate-spin" />
          ) : (
            <TrendingDown />
          )}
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
              No expense data available
            </p>
          </div>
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
