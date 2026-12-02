import type { ComponentProps } from 'react'
import type { TransactionStatus } from '@/interfaces/transaction'
import { cn } from '@/lib/utils'

const statusStyles: Record<TransactionStatus, string> = {
  paid: 'bg-success/10 border border-success/40 text-success',
  pending: 'bg-warning/10 border border-warning/40 text-warning',
  canceled:
    'bg-muted-foreground/10 border border-muted-foreground/40 text-muted-foreground',
}

interface StatusBadgeProps extends ComponentProps<'span'> {
  status: TransactionStatus
}

export function StatusBadge({ status, className, ...props }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        'px-2 py-0.5 inline-block rounded-full text-xs capitalize',
        statusStyles[status],
        className,
      )}
      {...props}
    >
      {status}
    </span>
  )
}
