'use client'

import { CircleAlert, Loader2, RefreshCw } from 'lucide-react'
import { type ComponentProps, useMemo, useSyncExternalStore } from 'react'
import { Pie, PieChart, type PieLabelRenderProps } from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/card'
import { Button } from '@/components/ui/button'
import {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart'
import { cn } from '@/lib/utils'
import type { TopExpenseCategories } from '../../types'

const desktopQuery = '(min-width: 64rem)'
const amountFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 2,
})
const percentageFormatter = new Intl.NumberFormat('pt-BR', {
  maximumFractionDigits: 1,
})

function subscribeToDesktop(onChange: () => void) {
  const media = window.matchMedia(desktopQuery)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

function renderAmountLabel({
  payload,
  x,
  y,
  textAnchor,
  dominantBaseline,
}: PieLabelRenderProps) {
  return (
    <text
      x={x}
      y={y}
      textAnchor={textAnchor}
      dominantBaseline={dominantBaseline}
      fill="var(--foreground)"
      className="text-xs font-medium"
    >
      {amountFormatter.format(Number(payload.amount))}
    </text>
  )
}

interface TopExpenseCategoriesCardProps extends ComponentProps<'div'> {
  data: TopExpenseCategories | undefined
  isLoading?: boolean
  isError?: boolean
  refetch: () => void
}

export function TopExpenseCategoriesCard({
  className,
  data: topExpenseCategories,
  isLoading,
  isError,
  refetch,
  ...props
}: TopExpenseCategoriesCardProps) {
  const isDesktop = useSyncExternalStore(
    subscribeToDesktop,
    () => window.matchMedia(desktopQuery).matches,
    () => false,
  )
  const isEmpty =
    !isLoading && !isError && topExpenseCategories?.categories.length === 0

  const chartData = useMemo(() => {
    if (!topExpenseCategories) return []

    return topExpenseCategories.categories.map((category) => ({
      ...category,
      fill: category.color,
    }))
  }, [topExpenseCategories])

  const chartConfig = useMemo(() => {
    if (!topExpenseCategories) {
      return {
        categories: {
          label: 'Categories',
        },
      } satisfies ChartConfig
    }

    return topExpenseCategories.categories.reduce(
      (acc, category) => {
        const percentage = percentageFormatter.format(category.percentage)
        acc[category.category] = {
          label: `${category.category} (${percentage}%)`,
          color: category.color,
        }

        return acc
      },
      {
        categories: {
          label: 'Categories',
        },
      } as ChartConfig,
    )
  }, [topExpenseCategories])

  return (
    <Card className={cn('min-w-0', className)} {...props}>
      <CardHeader>
        <CardTitle>Expenses by category</CardTitle>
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
              No expenses this month
            </p>
          </div>
        ) : (
          <>
            <ChartContainer
              config={chartConfig}
              className="aspect-auto h-48 w-full min-w-0 lg:h-62.5"
            >
              <PieChart>
                <ChartTooltip
                  cursor={false}
                  wrapperStyle={
                    isDesktop ? undefined : { maxWidth: 'calc(100% - 1rem)' }
                  }
                  content={
                    <ChartTooltipContent
                      className="w-56 max-w-full wrap-anywhere"
                      valueFormatter={(value) =>
                        typeof value === 'number'
                          ? amountFormatter.format(value)
                          : String(value)
                      }
                    />
                  }
                />

                <Pie
                  data={chartData}
                  dataKey="amount"
                  nameKey="category"
                  innerRadius={isDesktop ? 50 : '55%'}
                  labelLine={false}
                  label={isDesktop ? renderAmountLabel : false}
                />

                {isDesktop && (
                  <ChartLegend
                    align="right"
                    layout="vertical"
                    verticalAlign="middle"
                    content={
                      <ChartLegendContent
                        className="max-h-60 max-w-48 flex-col items-start justify-start overflow-y-auto wrap-anywhere"
                        nameKey="category"
                      />
                    }
                  />
                )}
              </PieChart>
            </ChartContainer>

            {!isDesktop && (
              <ul
                aria-label="Expense categories"
                className="w-full space-y-3 pt-3 text-xs"
              >
                {chartData.map(({ category, fill, amount, percentage }) => (
                  <li key={category} className="flex justify-between gap-3">
                    <span className="flex min-w-0 items-start gap-1.5">
                      <span
                        aria-hidden="true"
                        className="mt-1 size-2 shrink-0 rounded-xs"
                        style={{ backgroundColor: fill }}
                      />
                      <span className="wrap-anywhere">{category}</span>
                    </span>
                    <span className="flex min-w-0 max-w-[55%] flex-wrap justify-end gap-x-2 text-right tabular-nums">
                      <span className="min-w-0 wrap-anywhere">
                        {amountFormatter.format(amount)}
                      </span>
                      <span className="text-muted-foreground">
                        {percentageFormatter.format(percentage)}%
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}
