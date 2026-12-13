import type { ComponentProps } from 'react'
import { Badge } from '@/components/badge'
import type { TransactionStatus } from '@/interfaces/transaction'
import { cn } from '@/lib/utils'

const transactionStatusVariants = {
  pending: 'warning',
  paid: 'success',
  canceled: 'muted',
} satisfies Record<TransactionStatus, ComponentProps<typeof Badge>['variant']>

interface StatusBadgeProps
  extends Omit<ComponentProps<typeof Badge>, 'variant' | 'children'> {
  status: TransactionStatus
}

export function StatusBadge({ status, className, ...props }: StatusBadgeProps) {
  return (
    <Badge
      variant={transactionStatusVariants[status]}
      className={cn('capitalize', className)}
      {...props}
    >
      {status}
    </Badge>
  )
}
