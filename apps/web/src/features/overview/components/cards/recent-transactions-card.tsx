'use client'

import { ArrowDownLeft, ArrowUpRight, CircleAlert, Loader2 } from 'lucide-react'
import Link from 'next/link'
import type { ComponentProps } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/card'
import {
  List,
  ListItem,
  ListItemCell,
  ListItemContent,
  ListItemDescription,
  ListItemIcon,
  ListItemLeading,
  ListItemTitle,
} from '@/components/list'
import { StatusBadge } from '@/components/status-badge'
import { useOrg } from '@/hooks/use-org'
import { dayjs } from '@/lib/dayjs'
import { cn } from '@/lib/utils'
import type { RecentTransactions } from '../../types'

interface RecentTransactionsCardProps extends ComponentProps<'div'> {
  data: RecentTransactions | undefined
  isLoading?: boolean
  isError?: boolean
}

export function RecentTransactionsCard({
  className,
  data: recentTransactions,
  isLoading,
  isError,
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
          <List>
            {recentTransactions?.map((transaction) => {
              const isIncome = transaction.type === 'income'
              const relativeDate = dayjs(transaction.transactionDate).fromNow()

              return (
                <ListItem key={transaction.id}>
                  <ListItemLeading>
                    <ListItemIcon
                      className={cn(
                        isIncome
                          ? 'border-success/40 text-success'
                          : 'border-danger/40 text-danger',
                      )}
                    >
                      {isIncome ? <ArrowUpRight /> : <ArrowDownLeft />}
                    </ListItemIcon>

                    <ListItemContent>
                      <ListItemTitle>{transaction.title}</ListItemTitle>

                      <ListItemDescription className="lg:hidden">
                        {relativeDate}
                      </ListItemDescription>

                      {transaction.description && (
                        <ListItemDescription className="hidden lg:block">
                          {transaction.description}
                        </ListItemDescription>
                      )}
                    </ListItemContent>
                  </ListItemLeading>

                  <ListItemCell className="hidden w-32 lg:block">
                    <p className="text-sm text-muted-foreground">
                      {relativeDate}
                    </p>
                  </ListItemCell>

                  <ListItemCell className="hidden w-40 items-center gap-2 md:flex">
                    <div
                      className="size-2 shrink-0 rounded-full"
                      style={{
                        backgroundColor:
                          transaction.category?.color ??
                          'var(--color-chart-10)',
                      }}
                    />

                    <p className="text-sm text-muted-foreground truncate">
                      {transaction.category?.name ?? 'Uncategorized'}
                    </p>
                  </ListItemCell>

                  <ListItemCell
                    className={cn(
                      'w-24',
                      transaction.status === 'paid' && 'hidden md:block',
                    )}
                  >
                    <StatusBadge status={transaction.status} />
                  </ListItemCell>

                  <ListItemCell className="min-w-24 flex justify-end">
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
                  </ListItemCell>
                </ListItem>
              )
            })}
          </List>
        )}
      </CardContent>
    </Card>
  )
}
