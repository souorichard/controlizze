'use client'

import { CircleAlert } from 'lucide-react'
import Link from 'next/link'
import type { ComponentProps } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/card'
import { List } from '@/components/list'
import { TransactionListItem } from '@/components/transaction-list-item/transaction-list-item'
import { TransactionListItemSkeleton } from '@/components/transaction-list-item/transaction-list-item-skeleton'
import { useOrg } from '@/hooks/use-org'
import type { Transaction } from '@/interfaces/transaction'
import { cn } from '@/lib/utils'

interface RecentTransactionsCardProps extends ComponentProps<'div'> {
  data: Transaction[] | undefined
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
          Array.from({ length: 5 }).map((_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: This is a skeleton component, so using the index as a key is acceptable here.
            <TransactionListItemSkeleton key={i} />
          ))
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
            {recentTransactions?.map((transaction) => (
              <TransactionListItem
                key={transaction.id}
                transaction={transaction}
              />
            ))}
          </List>
        )}
      </CardContent>
    </Card>
  )
}
