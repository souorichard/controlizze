'use client'

import { CircleAlert, Loader2, RefreshCw } from 'lucide-react'
import { type ComponentProps, useMemo } from 'react'
import { Bar, BarChart, CartesianGrid, XAxis } from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/card'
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
          <div className="h-62.5 px-5 py-3 flex items-center justify-center gap-2 bg-popover/80 rounded-md">
            <Loader2 className="size-3.5 text-muted-foreground animate-spin" />
          </div>
        ) : isError ? (
          <div className="h-62.5 px-5 py-3 flex flex-col items-center justify-center gap-3 bg-popover/80 rounded-md">
            <div className="flex items-center justify-center gap-2">
              <div className="size-7 flex items-center justify-center bg-danger/10 rounded-md">
                <CircleAlert className="size-3.5 text-danger" />
              </div>

              <p className="text-sm text-muted-foreground">
                Something went wrong
              </p>
            </div>

            <Button size="sm" variant="ghost" onClick={() => refetch()}>
              <RefreshCw className="size-3.5" /> Try again
            </Button>
          </div>
        ) : isEmpty ? (
          <div className="h-62.5 px-5 py-3 flex items-center justify-center gap-2 bg-popover/80 rounded-md">
            <div className="size-7 flex items-center justify-center bg-primary/10 rounded-md">
              <CircleAlert className="size-3.5 text-primary" />
            </div>

            <p className="text-sm text-muted-foreground">
              No transactions in this period
            </p>
          </div>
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
