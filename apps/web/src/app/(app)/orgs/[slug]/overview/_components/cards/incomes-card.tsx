'use client'

import { useQuery } from '@tanstack/react-query'
import { CircleAlert, LoaderCircle, TrendingUp } from 'lucide-react'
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
import { cn } from '@/lib/utils'
import { getTransactionsAmountMetricsAction } from '../../actions'
import { AmountsCardSkeleton } from '../skeletons/amounts-card-skeleton'

interface IncomesCardProps extends ComponentProps<'div'> {}

export function IncomesCard({ className, ...props }: IncomesCardProps) {
  const org = useOrg()

  const {
    data: incomes,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['metrics', org, 'incomes'],
    queryFn: () => getTransactionsAmountMetricsAction({ type: 'INCOME' }),
  })

  const isEmpty = !isLoading && !isError && !incomes

  const diff = incomes?.diffFromLastMonth

  const diffVariant =
    diff == null || diff === 0 ? 'default' : diff > 0 ? 'success' : 'danger'

  const formattedDiff =
    diff == null
      ? '--%'
      : `${diff > 0 ? '+' : ''}${diff.toLocaleString('pt-BR', {
          maximumFractionDigits: 1,
        })}%`

  return (
    <MetricCard className={className} {...props}>
      <MetricCardHeader>
        <MetricCardLabel>Total incomes</MetricCardLabel>
        <MetricCardIcon variant={isLoading ? 'loading' : 'success'}>
          {isLoading ? (
            <LoaderCircle className="animate-spin" />
          ) : (
            <TrendingUp />
          )}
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
              No income data available
            </p>
          </div>
        ) : (
          <>
            <MetricCardValue variant="success">
              {incomes?.amount.toLocaleString('pt-BR', {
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
