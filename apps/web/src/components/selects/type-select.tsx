import type { ComponentProps } from 'react'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { TransactionType } from '@/interfaces/transaction'

const types: { value: TransactionType; label: string }[] = [
  { value: 'income', label: 'Income' },
  { value: 'expense', label: 'Expense' },
]

interface TypeSelectProps extends ComponentProps<typeof Select> {
  className?: string
  includeAll?: boolean
}

export function TypeSelect({
  className,
  includeAll = false,
  value,
  onValueChange,
  disabled,
  ...props
}: TypeSelectProps) {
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
        <SelectValue placeholder={includeAll ? 'All types' : 'Select type'} />
      </SelectTrigger>

      <SelectContent position="popper">
        <SelectGroup>
          {includeAll && <SelectItem value="all">All types</SelectItem>}

          {types.map((type) => (
            <SelectItem key={type.value} value={type.value}>
              {type.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}
