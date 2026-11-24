'use client'

import { useQuery } from '@tanstack/react-query'
import { LoaderCircle, TrendingUp } from 'lucide-react'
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

  return (
    <MetricCard className={className}>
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
          <p className="text-sm text-destructive">
            Unable to load income metrics.
          </p>
        ) : isEmpty ? (
          <p className="text-sm text-muted-foreground">
            No income data available.
          </p>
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
                  'font-medium',
                  diffVariant === 'success' && 'text-success',
                  diffVariant === 'danger' && 'text-destructive',
                  diffVariant === 'default' && 'text-muted-foreground',
                )}
              >
                {diff == null ? '--%' : `${diff > 0 ? '+' : ''}${diff}%`}
              </span>{' '}
              compared to last month
            </MetricCardDescription>
          </>
        )}
      </MetricCardContent>
    </MetricCard>
  )
}
