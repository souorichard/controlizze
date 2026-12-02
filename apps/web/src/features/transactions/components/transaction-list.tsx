import { CircleAlert, EllipsisVertical } from 'lucide-react'
import type { ComponentProps } from 'react'
import { Card, CardContent } from '@/components/card'
import { List } from '@/components/list'
import { TransactionListItem } from '@/components/transaction-list-item/transaction-list-item'
import { TransactionListItemSkeleton } from '@/components/transaction-list-item/transaction-list-item-skeleton'
import { Button } from '@/components/ui/button'
import type { Transaction } from '@/interfaces/transaction'

interface TransactionListProps extends ComponentProps<'div'> {
  transactions: Transaction[] | undefined
  isLoading?: boolean
  isError?: boolean
}

export function TransactionList({
  className,
  transactions,
  isLoading,
  isError,
  ...props
}: TransactionListProps) {
  const isEmpty = !isLoading && !isError && transactions?.length === 0

  return (
    <Card className={className} {...props}>
      <CardContent flush>
        {isLoading ? (
          Array.from({ length: 10 }).map((_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: This is a skeleton component, so using the index as a key is acceptable here.
            <TransactionListItemSkeleton key={i} showActions />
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
            {transactions?.map((transaction) => (
              <TransactionListItem
                key={transaction.id}
                transaction={transaction}
                actions={
                  <Button size="icon" variant="ghost">
                    <EllipsisVertical className="size-4" />
                  </Button>
                }
              />
            ))}
          </List>
        )}
      </CardContent>
    </Card>
  )
}
