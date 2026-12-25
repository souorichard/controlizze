import type { ComponentProps } from 'react'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { RecurrenceFrequency } from '@/interfaces/recurrence'

const allFrequenciesValue = 'all-frequencies'

const frequencies: { value: RecurrenceFrequency; label: string }[] = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' },
]

interface FrequencySelectProps extends ComponentProps<typeof Select> {
  className?: string
  includeAll?: boolean
}

export function FrequencySelect({
  className,
  includeAll = false,
  value,
  onValueChange,
  disabled,
  ...props
}: FrequencySelectProps) {
  const filterValue = value || allFrequenciesValue
  const canClear = includeAll && !!value && !disabled && !!onValueChange

  function handleFilterChange(optionValue: string) {
    onValueChange?.(optionValue === allFrequenciesValue ? '' : optionValue)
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
        <SelectValue placeholder="Select frequency" />
      </SelectTrigger>

      <SelectContent position="popper">
        <SelectGroup>
          {includeAll && (
            <SelectItem value={allFrequenciesValue}>All frequencies</SelectItem>
          )}

          {frequencies.map((frequency) => (
            <SelectItem key={frequency.value} value={frequency.value}>
              {frequency.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}
