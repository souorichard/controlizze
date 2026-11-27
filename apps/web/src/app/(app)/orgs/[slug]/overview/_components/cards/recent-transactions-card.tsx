'use client'

import { ArrowDownLeft, ArrowUpRight, CircleAlert, Loader2 } from 'lucide-react'
import Link from 'next/link'
import type { ComponentProps } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/card'
import { StatusBadge } from '@/components/status-badge'
import { useOrg } from '@/hooks/use-org'
import { dayjs } from '@/lib/dayjs'
import { cn } from '@/lib/utils'
import type { RecentTransactions } from '../../types'

interface RecentTransactionsCardProps extends ComponentProps<'div'> {
  data: RecentTransactions | undefined
  isLoading?: boolean
  isError?: boolean
  refetch: () => void
}

export function RecentTransactionsCard({
  className,
  data: recentTransactions,
  isLoading,
  isError,
  refetch,
  ...props
}: RecentTransactionsCardProps) {
  const org = useOrg()

  const isEmpty = !isLoading && !isError && recentTransactions?.length === 0

  return (
    <Card className={cn('', className)} {...props}>
      <CardHeader bordered>
        <CardTitle>Recent transactions</CardTitle>

        <Link
          href={`/orgs/${org}/transactions`}
          className="ml-auto text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          View all
        </Link>
      </CardHeader>

      <CardContent flush>
        {isLoading ? (
          <div className="h-62.5 px-5 py-3 flex items-center justify-center gap-2 bg-popover/80">
            <Loader2 className="size-3.5 text-muted-foreground animate-spin" />
          </div>
        ) : isError ? (
          <div className="h-62.5 px-5 py-3 flex items-center justify-center gap-2 bg-popover/80">
            <div className="size-7 flex items-center justify-center bg-danger/10 rounded-md">
              <CircleAlert className="size-3.5 text-danger" />
            </div>

            <p className="text-sm text-muted-foreground">
              Something went wrong
            </p>
          </div>
        ) : isEmpty ? (
          <div className="h-62.5 px-5 py-3 flex items-center justify-center gap-2 bg-popover/80">
            <div className="size-7 flex items-center justify-center bg-primary/10 rounded-md">
              <CircleAlert className="size-3.5 text-primary" />
            </div>

            <p className="text-sm text-muted-foreground">No transactions yet</p>
          </div>
        ) : (
          recentTransactions?.map((transaction) => {
            const isIncome = transaction.type === 'income'
            const relativeDate = dayjs(transaction.transactionDate).fromNow()

            return (
              <div
                key={transaction.id}
                className="h-15 px-5 flex items-center gap-4 transition-colors not-last:border-b hover:bg-surface"
              >
                <div className="min-w-0 flex-1 flex items-center gap-3">
                  <div
                    className={cn(
                      'size-8 shrink-0 flex items-center justify-center border-2 rounded-md [&_svg]:size-4 [&_svg]:shrink-0',
                      isIncome
                        ? 'border-success/40 text-success'
                        : 'border-danger/40 text-danger',
                    )}
                  >
                    {isIncome ? <ArrowUpRight /> : <ArrowDownLeft />}
                  </div>

                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">
                      {transaction.title}
                    </p>

                    <p className="text-xs text-muted-foreground truncate lg:hidden">
                      {relativeDate}
                    </p>

                    {transaction.description && (
                      <p className="hidden text-xs text-muted-foreground truncate lg:block">
                        {transaction.description}
                      </p>
                    )}
                  </div>
                </div>

                <div className="hidden w-32 shrink-0 lg:block">
                  <p className="text-sm text-muted-foreground">
                    {relativeDate}
                  </p>
                </div>

                <div className="hidden w-40 shrink-0 items-center gap-2 md:flex">
                  <div
                    className="size-2 shrink-0 rounded-full"
                    style={{
                      backgroundColor:
                        transaction.category?.color ?? 'var(--color-chart-10)',
                    }}
                  />
                  <p className="text-sm text-muted-foreground truncate">
                    {transaction.category?.name ?? 'Uncategorized'}
                  </p>
                </div>

                <div
                  className={cn(
                    'w-24 shrink-0',
                    transaction.status === 'paid' && 'hidden md:block',
                  )}
                >
                  <StatusBadge status={transaction.status} />
                </div>

                <div className="min-w-24 shrink-0 flex justify-end">
                  <p
                    className={cn(
                      'text-sm font-semibold',
                      isIncome ? 'text-success' : 'text-danger',
                    )}
                  >
                    {isIncome ? '+' : '-'}
                    {transaction.amount.toLocaleString('pt-BR', {
                      style: 'currency',
                      currency: 'BRL',
                      minimumFractionDigits: 2,
                    })}
                  </p>
                </div>
              </div>
            )
          })
        )}
      </CardContent>
    </Card>
  )
}
