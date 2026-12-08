import { Repeat } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import type { Recurrence } from '@/interfaces/recurrence'
import { dayjs } from '@/lib/dayjs'
import { cn } from '@/lib/utils'
import { formatAmount } from '@/utils/format-amount'
import { formatRecurrenceFrequency } from '@/utils/format-recurrence-frequency'
import {
  ListItem,
  ListItemCell,
  ListItemContent,
  ListItemDescription,
  ListItemIcon,
  ListItemLeading,
  ListItemTitle,
} from '../list'
import { RecurrenceStatusBadge } from '../recurrence-status-badge'

interface RecurrenceListItemProps extends ComponentProps<'div'> {
  recurrence: Recurrence
  actions?: ReactNode
}

export function RecurrenceListItem({
  className,
  recurrence,
  actions,
  ...props
}: RecurrenceListItemProps) {
  const isIncome = recurrence.type === 'income'

  const hasNextExecution =
    recurrence.status === 'active' && !recurrence.isScheduleEnded

  const frequency = formatRecurrenceFrequency(
    recurrence.frequency,
    recurrence.interval,
  )

  const nextExecution = hasNextExecution
    ? `Next: ${dayjs(recurrence.nextExecutionDate).format('MMM D, YYYY')}`
    : 'Not scheduled'

  return (
    <ListItem className={className} {...props}>
      <ListItemLeading>
        <ListItemIcon
          className={cn(
            isIncome
              ? 'border-success/40 text-success'
              : 'border-danger/40 text-danger',
          )}
        >
          <Repeat />
        </ListItemIcon>

        <ListItemContent>
          <ListItemTitle>{recurrence.title}</ListItemTitle>

          <ListItemDescription className="lg:hidden">
            {frequency} · {nextExecution}
          </ListItemDescription>

          {recurrence.description && (
            <ListItemDescription className="hidden lg:block">
              {recurrence.description}
            </ListItemDescription>
          )}
        </ListItemContent>
      </ListItemLeading>

      <ListItemCell className="hidden w-44 lg:block">
        <p className="text-sm font-medium">{frequency}</p>

        <p className="text-xs text-muted-foreground">{nextExecution}</p>
      </ListItemCell>

      <ListItemCell className="hidden w-50 items-center gap-2 md:flex">
        <div
          className="size-2 shrink-0 rounded-full"
          style={{
            backgroundColor:
              recurrence.category?.color ?? 'var(--color-chart-10)',
          }}
        />

        <p className="truncate text-sm text-muted-foreground">
          {recurrence.category?.name ?? 'Uncategorized'}
        </p>
      </ListItemCell>

      <ListItemCell className="hidden w-32 md:block">
        <RecurrenceStatusBadge recurrenceStatus={recurrence.status} />
      </ListItemCell>

      <ListItemCell className="flex min-w-24 justify-end">
        <p
          className={cn(
            'text-sm font-semibold',
            isIncome ? 'text-success' : 'text-danger',
          )}
        >
          {isIncome ? '+' : '-'}
          {formatAmount(recurrence.amount, true)}
        </p>
      </ListItemCell>

      {actions && (
        <ListItemCell className="w-8 shrink-0">{actions}</ListItemCell>
      )}
    </ListItem>
  )
}
