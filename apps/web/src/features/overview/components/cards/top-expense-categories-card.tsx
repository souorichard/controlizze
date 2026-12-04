'use client'

import { CircleAlert, RefreshCw } from 'lucide-react'
import { type ComponentProps, useMemo, useSyncExternalStore } from 'react'
import { Label, Pie, PieChart, type PieLabelRenderProps } from 'recharts'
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
          <ContentState className="h-62.5">
            <ContentStateContent>
              <ContentStateIcon variant="loading">
                <Spinner />
              </ContentStateIcon>

              <ContentStateMessage>Loading expenses...</ContentStateMessage>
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

              <ContentStateMessage>No expenses this month</ContentStateMessage>
            </ContentStateContent>
          </ContentState>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-2">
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
                  innerRadius={isDesktop ? 70 : 60}
                  labelLine={false}
                  label={isDesktop ? renderAmountLabel : false}
                >
                  <Label
                    content={({ viewBox }) => {
                      if (viewBox && 'cx' in viewBox && 'cy' in viewBox) {
                        const { cx, cy } = viewBox

                        return (
                          <text
                            x={cx}
                            y={cy}
                            textAnchor="middle"
                            dominantBaseline="middle"
                          >
                            <tspan
                              x={cx}
                              dy={-8}
                              className="text-sm font-semibold fill-foreground"
                            >
                              {amountFormatter.format(
                                topExpenseCategories?.totalAmount ?? 0,
                              )}
                            </tspan>
                            <tspan
                              x={cx}
                              dy={18}
                              className="text-xs fill-muted-foreground"
                            >
                              Total expenses
                            </tspan>
                          </text>
                        )
                      }

                      return null
                    }}
                  />
                </Pie>
              </PieChart>
            </ChartContainer>

            <ul
              aria-label="Expense categories"
              className="grid w-full grid-cols-[minmax(0,1fr)_fit-content(45%)_max-content] gap-3 pt-3 text-xs lg:max-h-60 lg:w-auto lg:max-w-48 lg:grid-cols-[minmax(0,1fr)_max-content] lg:gap-y-4 lg:overflow-y-auto lg:pt-0"
            >
              {chartData.map(({ category, fill, amount, percentage }) => (
                <li
                  key={category}
                  className="col-span-full grid grid-cols-subgrid items-start"
                >
                  <span className="flex min-w-0 items-start gap-1.5 text-muted-foreground">
                    <span
                      aria-hidden="true"
                      className="mt-1 size-2 shrink-0 rounded-xs"
                      style={{ backgroundColor: fill }}
                    />
                    <span className="wrap-anywhere">{category}</span>
                  </span>
                  <span className="min-w-0 text-right font-medium text-foreground tabular-nums wrap-anywhere lg:hidden">
                    {amountFormatter.format(amount)}
                  </span>
                  <span className="text-right text-muted-foreground tabular-nums lg:font-medium lg:text-foreground">
                    {percentageFormatter.format(percentage)}%
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
