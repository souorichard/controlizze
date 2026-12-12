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
          placeholder={includeAll ? 'All frequencies' : 'Select frequency'}
        />
      </SelectTrigger>

      <SelectContent position="popper">
        <SelectGroup>
          {includeAll && <SelectItem value="all">All frequencies</SelectItem>}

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
