'use client'

import { CircleAlert, LoaderCircle, Wallet } from 'lucide-react'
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
import type { TransactionsBalanceAmount } from '../../types'

interface BalanceCardProps extends ComponentProps<'div'> {
  data: TransactionsBalanceAmount | undefined
  isLoading?: boolean
  isError?: boolean
}

export function BalanceCard({
  className,
  data: balance,
  isLoading,
  isError,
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
        <MetricCardIcon variant={isLoading ? 'loading' : 'default'}>
          {isLoading ? <LoaderCircle className="animate-spin" /> : <Wallet />}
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
              No income data available
            </p>
          </div>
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
