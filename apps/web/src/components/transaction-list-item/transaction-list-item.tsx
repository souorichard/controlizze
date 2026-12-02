import { ArrowDownLeft, ArrowUpRight } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import type { Transaction } from '@/interfaces/transaction'
import { dayjs } from '@/lib/dayjs'
import { cn } from '@/lib/utils'
import {
  ListItem,
  ListItemCell,
  ListItemContent,
  ListItemDescription,
  ListItemIcon,
  ListItemLeading,
  ListItemTitle,
} from '../list'
import { StatusBadge } from '../status-badge'

interface TransactionListItemProps extends ComponentProps<'div'> {
  transaction: Transaction
  actions?: ReactNode
}

export function TransactionListItem({
  className,
  transaction,
  actions,
  ...props
}: TransactionListItemProps) {
  const isIncome = transaction.type === 'income'
  const relativeDate = dayjs(transaction.transactionDate).fromNow()

  return (
    <ListItem key={transaction.id} className={className} {...props}>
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

          {true && (
            <ListItemDescription className="hidden lg:block">
              {transaction.description}
            </ListItemDescription>
          )}
        </ListItemContent>
      </ListItemLeading>

      <ListItemCell className="hidden w-32 lg:block">
        <p className="text-sm text-muted-foreground">{relativeDate}</p>
      </ListItemCell>

      <ListItemCell className="hidden w-50 items-center gap-2 md:flex">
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
      </ListItemCell>

      <ListItemCell className="hidden w-32 md:block">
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

      {actions && (
        <ListItemCell className="w-8 shrink-0 md:opacity-0 md:transition-opacity md:group-hover:opacity-100">
          {actions}
        </ListItemCell>
      )}
    </ListItem>
  )
}
