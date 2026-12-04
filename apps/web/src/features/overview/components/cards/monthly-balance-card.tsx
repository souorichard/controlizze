'use client'

import { CircleAlert, RefreshCw } from 'lucide-react'
import { type ComponentProps, useMemo } from 'react'
import { Bar, BarChart, CartesianGrid, XAxis } from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/card'
import {
  ContentState,
  ContentStateContent,
  ContentStateIcon,
  ContentStateMessage,
} from '@/components/content-state'
import { Spinner } from '@/components/spinner'
import { Button } from '@/components/ui/button'
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart'
import { dayjs } from '@/lib/dayjs'
import { cn } from '@/lib/utils'
import type { MonthlyBalance } from '../../types'

interface MonthlyBalanceCardProps extends ComponentProps<'div'> {
  data: MonthlyBalance | undefined
  isLoading?: boolean
  isError?: boolean
  refetch: () => void
}

export function MonthlyBalanceCard({
  className,
  data: monthlyBalance,
  isLoading,
  isError,
  refetch,
  ...props
}: MonthlyBalanceCardProps) {
  const isEmpty =
    !isLoading && !isError && monthlyBalance?.every((item) => item.amount === 0)

  const chartData = useMemo(
    () =>
      monthlyBalance?.map((item) => ({
        ...item,
        fill:
          item.amount > 0
            ? 'var(--success)'
            : item.amount < 0
              ? 'var(--danger)'
              : 'var(--muted-foreground)',
      })),
    [monthlyBalance],
  )

  const chartConfig = {
    balances: {
      label: 'Balances',
    },
    amount: {
      label: 'Balance',
    },
  } satisfies ChartConfig

  return (
    <Card className={cn('', className)} {...props}>
      <CardHeader>
        <CardTitle>Monthly balance</CardTitle>

        <span className="ml-auto text-xs text-muted-foreground">
          Last 6 months
        </span>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <ContentState className="h-62.5">
            <ContentStateContent>
              <ContentStateIcon variant="loading">
                <Spinner className="animate-spin" />
              </ContentStateIcon>

              <ContentStateMessage>Loading balances...</ContentStateMessage>
            </ContentStateContent>
          </ContentState>
        ) : isError ? (
          <ContentState className="h-62.5">
            <ContentStateContent>
              <ContentStateIcon variant="danger">
                <CircleAlert />
              </ContentStateIcon>

              <ContentStateMessage>Something went wrong</ContentStateMessage>
            </ContentStateContent>

            <Button size="sm" variant="ghost" onClick={() => refetch()}>
              <RefreshCw className="size-3.5" /> Try again
            </Button>
          </ContentState>
        ) : isEmpty ? (
          <ContentState className="h-62.5">
            <ContentStateContent>
              <ContentStateIcon>
                <CircleAlert />
              </ContentStateIcon>

              <ContentStateMessage>
                No balances in this period
              </ContentStateMessage>
            </ContentStateContent>
          </ContentState>
        ) : (
          <ChartContainer
            config={chartConfig}
            className="aspect-auto h-62.5 w-full"
          >
            <BarChart
              accessibilityLayer
              data={chartData}
              margin={{
                left: 12,
                right: 12,
              }}
            >
              <ChartTooltip
                cursor={false}
                content={
                  <ChartTooltipContent
                    className="w-56"
                    labelFormatter={(value) => dayjs(value).format('MMMM')}
                    valueFormatter={(value) =>
                      typeof value === 'number'
                        ? value.toLocaleString('pt-BR', {
                            style: 'currency',
                            currency: 'BRL',
                          })
                        : String(value)
                    }
                  />
                }
              />

              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                interval={0}
                tickFormatter={(value) => dayjs(value).format('MMM')}
              />

              <Bar
                dataKey="amount"
                type="monotone"
                radius={8}
                isAnimationActive
              />
            </BarChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  )
}
