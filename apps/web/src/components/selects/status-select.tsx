import type { ComponentProps } from 'react'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { RecurrenceStatus } from '@/interfaces/recurrence'
import type { TransactionStatus } from '@/interfaces/transaction'

const transactionStatuses: { value: TransactionStatus; label: string }[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'paid', label: 'Paid' },
  { value: 'canceled', label: 'Canceled' },
]

const recurrenceStatuses: { value: RecurrenceStatus; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'paused', label: 'Paused' },
  { value: 'canceled', label: 'Canceled' },
]

interface StatusSelectProps extends ComponentProps<typeof Select> {
  className?: string
  isRecurrence?: boolean
  includeAll?: boolean
}

export function StatusSelect({
  className,
  isRecurrence = false,
  includeAll = false,
  value,
  onValueChange,
  disabled,
  ...props
}: StatusSelectProps) {
  const statuses = isRecurrence ? recurrenceStatuses : transactionStatuses

  const canClear =
    includeAll && value && value !== 'all' && !disabled && !!onValueChange

  return (
    <Select
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
      {...props}
    >
      <SelectTrigger
        className={className}
        disabled={disabled}
        onClear={canClear ? () => onValueChange?.('all') : undefined}
      >
        <SelectValue
          placeholder={includeAll ? 'All statuses' : 'Select status'}
        />
      </SelectTrigger>

      <SelectContent position="popper">
        <SelectGroup>
          {includeAll && <SelectItem value="all">All statuses</SelectItem>}

          {statuses.map((status) => (
            <SelectItem key={status.value} value={status.value}>
              {status.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}
