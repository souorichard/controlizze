'use client'

import { CircleAlert, Loader2, RefreshCw } from 'lucide-react'
import { type ComponentProps, useMemo } from 'react'
import { Pie, PieChart } from 'recharts'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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
  const isEmpty = !isLoading && !isError && topExpenseCategories?.length === 0

  const chartData = useMemo(() => {
    if (!topExpenseCategories) return []

    return topExpenseCategories.map((category, index) => ({
      ...category,
      fill: `var(--chart-${(index % 10) + 1})`,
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

    return topExpenseCategories.reduce(
      (acc, category, index) => {
        acc[category.category] = {
          label: category.category,
          color: `var(--chart-${(index % 10) + 1})`,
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
    <Card className={cn('', className)} {...props}>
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

            <p className="text-sm text-muted-foreground">No transactions yet</p>
          </div>
        ) : (
          <ChartContainer
            config={chartConfig}
            className="aspect-auto h-62.5 w-full"
          >
            <PieChart>
              <ChartTooltip
                cursor={false}
                content={
                  <ChartTooltipContent
                    className="w-56"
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

              <Pie
                data={chartData}
                dataKey="amount"
                nameKey="category"
                innerRadius={50}
                labelLine={false}
                label={({ payload, ...props }) => (
                  <text
                    x={props.x}
                    y={props.y}
                    textAnchor={props.textAnchor}
                    dominantBaseline={props.dominantBaseline}
                    fill="var(--foreground)"
                    className="text-xs font-medium"
                  >
                    {Number(payload.amount).toLocaleString('pt-BR', {
                      style: 'currency',
                      currency: 'BRL',
                      minimumFractionDigits: 2,
                    })}
                  </text>
                )}
              />

              <ChartLegend
                align="right"
                layout="vertical"
                verticalAlign="middle"
                content={
                  <ChartLegendContent className="flex-col items-start" />
                }
              />
            </PieChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  )
}
