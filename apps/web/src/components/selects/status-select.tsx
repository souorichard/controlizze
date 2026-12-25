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

const allStatusesValue = 'all-statuses'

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
  includeAll?: boolean
  isRecurrence?: boolean
}

export function StatusSelect({
  className,
  includeAll = false,
  isRecurrence = false,
  value,
  onValueChange,
  disabled,
  ...props
}: StatusSelectProps) {
  const statuses = isRecurrence ? recurrenceStatuses : transactionStatuses

  const filterValue = value || allStatusesValue
  const canClear = includeAll && !!value && !disabled && !!onValueChange

  function handleFilterChange(optionValue: string) {
    onValueChange?.(optionValue === allStatusesValue ? '' : optionValue)
  }

  return (
    <Select
      value={includeAll ? filterValue : value}
      onValueChange={includeAll ? handleFilterChange : onValueChange}
      disabled={disabled}
      {...props}
    >
      <SelectTrigger
        className={className}
        disabled={disabled}
        onClear={canClear ? () => onValueChange?.('') : undefined}
      >
        <SelectValue placeholder="Select status" />
      </SelectTrigger>

      <SelectContent position="popper">
        <SelectGroup>
          {includeAll && (
            <SelectItem value={allStatusesValue}>All statuses</SelectItem>
          )}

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
