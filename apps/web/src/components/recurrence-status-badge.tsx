import type { ComponentProps } from 'react'
import { Badge } from '@/components/badge'
import type { RecurrenceStatus } from '@/interfaces/recurrence'
import { cn } from '@/lib/utils'

const recurrenceStatusVariants = {
  active: 'success',
  paused: 'warning',
  canceled: 'muted',
} satisfies Record<RecurrenceStatus, ComponentProps<typeof Badge>['variant']>

interface RecurrenceStatusBadgeProps
  extends Omit<ComponentProps<typeof Badge>, 'variant' | 'children'> {
  status: RecurrenceStatus
}

export function RecurrenceStatusBadge({
  status,
  className,
  ...props
}: RecurrenceStatusBadgeProps) {
  return (
    <Badge
      variant={recurrenceStatusVariants[status]}
      className={cn('capitalize', className)}
      {...props}
    >
      {status}
    </Badge>
  )
}
