'use client'

import { CircleAlert, RefreshCw } from 'lucide-react'
import type { ComponentProps } from 'react'
import { Area, AreaChart, CartesianGrid, XAxis } from 'recharts'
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
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart'
import { dayjs } from '@/lib/dayjs'
import { cn } from '@/lib/utils'
import type { TransactionsPerMonth } from '../../types'

const chartConfig = {
  transactions: {
    label: 'Transactions',
  },
  incomes: {
    label: 'Incomes',
    color: 'var(--success)',
  },
  expenses: {
    label: 'Expenses',
    color: 'var(--danger)',
  },
} satisfies ChartConfig

interface TransactionsPerMonthCardProps extends ComponentProps<'div'> {
  data: TransactionsPerMonth | undefined
  isLoading?: boolean
  isError?: boolean
  refetch: () => void
}

export function TransactionsPerMonthCard({
  className,
  data: transactionsPerMonth,
  isLoading,
  isError,
  refetch,
  ...props
}: TransactionsPerMonthCardProps) {
  const isEmpty =
    !isLoading &&
    !isError &&
    transactionsPerMonth?.every(
      (item) => item.incomes === 0 && item.expenses === 0,
    )

  console.log(transactionsPerMonth)

  return (
    <Card className={cn('', className)} {...props}>
      <CardHeader>
        <CardTitle>Incomes x Expenses</CardTitle>

        <span className="ml-auto text-xs text-muted-foreground">
          Last 12 months
        </span>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <ContentState className="h-62.5">
            <ContentStateContent>
              <ContentStateIcon variant="loading">
                <Spinner />
              </ContentStateIcon>

              <ContentStateMessage>Loading transactions...</ContentStateMessage>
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
                No transactions in this period
              </ContentStateMessage>
            </ContentStateContent>
          </ContentState>
        ) : (
          <ChartContainer
            config={chartConfig}
            className="aspect-auto h-62.5 w-full"
          >
            <AreaChart data={transactionsPerMonth}>
              <defs>
                <linearGradient id="fillIncomes" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="5%"
                    stopColor="var(--color-incomes)"
                    stopOpacity={0.8}
                  />
                  <stop
                    offset="95%"
                    stopColor="var(--color-incomes)"
                    stopOpacity={0.1}
                  />
                </linearGradient>
                <linearGradient id="fillExpenses" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="5%"
                    stopColor="var(--color-expenses)"
                    stopOpacity={0.8}
                  />
                  <stop
                    offset="95%"
                    stopColor="var(--color-expenses)"
                    stopOpacity={0.1}
                  />
                </linearGradient>
              </defs>
              <ChartTooltip
                cursor={false}
                content={
                  <ChartTooltipContent
                    indicator="dot"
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
                padding={{ left: 8, right: 8 }}
                tickFormatter={(value) => dayjs(value).format('MMM')}
              />

              <Area
                dataKey="incomes"
                type="monotone"
                fill="url(#fillIncomes)"
                strokeWidth={2}
                stroke="var(--color-incomes)"
                isAnimationActive
              />
              <Area
                dataKey="expenses"
                type="monotone"
                fill="url(#fillExpenses)"
                strokeWidth={2}
                stroke="var(--color-expenses)"
                isAnimationActive
              />

              <ChartLegend content={<ChartLegendContent />} />
            </AreaChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  )
}
