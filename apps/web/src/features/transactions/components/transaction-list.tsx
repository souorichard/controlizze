import {
  defineAbilityFor,
  transactionSchema,
  type User,
} from '@controlizze/rbac'
import { CircleAlert } from 'lucide-react'
import type { ComponentProps } from 'react'
import { Card, CardContent } from '@/components/card'
import {
  ContentState,
  ContentStateContent,
  ContentStateIcon,
  ContentStateMessage,
} from '@/components/content-state'
import { List } from '@/components/list'
import { TransactionListItem } from '@/components/transaction-list-item/transaction-list-item'
import { TransactionListItemSkeleton } from '@/components/transaction-list-item/transaction-list-item-skeleton'
import type { Transaction } from '@/interfaces/transaction'
import { TransactionActions } from './transaction-actions'

interface TransactionListProps extends ComponentProps<'div'> {
  actor: User
  transactions: Transaction[] | undefined
  isLoading?: boolean
  isError?: boolean
}

export function TransactionList({
  actor,
  className,
  transactions,
  isLoading,
  isError,
  ...props
}: TransactionListProps) {
  const isEmpty = !isLoading && !isError && transactions?.length === 0
  const { can } = defineAbilityFor(actor)

  return (
    <Card className={className} {...props}>
      <CardContent flush>
        {isLoading ? (
          Array.from({ length: 10 }).map((_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: This is a skeleton component, so using the index as a key is acceptable here.
            <TransactionListItemSkeleton key={i} showActions />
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
            {transactions?.map((transaction) => {
              const subject = transactionSchema.safeParse({
                id: transaction.id,
                ownerId: transaction.owner?.id ?? null,
              })

              return (
                <TransactionListItem
                  key={transaction.id}
                  transaction={transaction}
                  actions={
                    subject.success &&
                    can('update', subject.data) && (
                      <TransactionActions
                        transactionId={transaction.id}
                        transactionStatus={transaction.status}
                      />
                    )
                  }
                />
              )
            })}
          </List>
        )}
      </CardContent>
    </Card>
  )
}
