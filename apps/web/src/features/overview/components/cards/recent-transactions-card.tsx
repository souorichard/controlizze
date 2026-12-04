'use client'

import { CircleAlert } from 'lucide-react'
import Link from 'next/link'
import type { ComponentProps } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/card'
import {
  ContentState,
  ContentStateContent,
  ContentStateIcon,
  ContentStateMessage,
} from '@/components/content-state'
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
          <ContentState className="h-62.5">
            <ContentStateContent>
              <ContentStateIcon variant="danger">
                <CircleAlert />
              </ContentStateIcon>

              <ContentStateMessage>Something went wrong</ContentStateMessage>
            </ContentStateContent>
          </ContentState>
        ) : isEmpty ? (
          <ContentState className="h-62.5">
            <ContentStateContent>
              <ContentStateIcon>
                <CircleAlert />
              </ContentStateIcon>

              <ContentStateMessage>No transactions yet</ContentStateMessage>
            </ContentStateContent>
          </ContentState>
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
