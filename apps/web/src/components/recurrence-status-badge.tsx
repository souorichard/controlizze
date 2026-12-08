import type { ComponentProps } from 'react'
import type { RecurrenceStatus } from '@/interfaces/recurrence'
import { cn } from '@/lib/utils'

const recurrencestatusStyles: Record<RecurrenceStatus, string> = {
  active: 'bg-success/10 border border-success/40 text-success',
  paused: 'bg-warning/10 border border-warning/40 text-warning',
  canceled:
    'bg-muted-foreground/10 border border-muted-foreground/40 text-muted-foreground',
}

interface RecurrenceStatusBadgeProps extends ComponentProps<'span'> {
  recurrenceStatus: RecurrenceStatus
}

export function RecurrenceStatusBadge({
  recurrenceStatus,
  className,
  ...props
}: RecurrenceStatusBadgeProps) {
  return (
    <span
      className={cn(
        'px-2 py-0.5 inline-block rounded-full text-xs capitalize',
        recurrencestatusStyles[recurrenceStatus],
        className,
      )}
      {...props}
    >
      {recurrenceStatus}
    </span>
  )
}
