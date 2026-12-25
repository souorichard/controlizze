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

const allTypesValue = 'all-types'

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
  const filterValue = value || allTypesValue
  const canClear = includeAll && !!value && !disabled && !!onValueChange

  function handleFilterChange(optionValue: string) {
    onValueChange?.(optionValue === allTypesValue ? '' : optionValue)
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
        <SelectValue placeholder="Select type" />
      </SelectTrigger>

      <SelectContent position="popper">
        <SelectGroup>
          {includeAll && (
            <SelectItem value={allTypesValue}>All types</SelectItem>
          )}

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
