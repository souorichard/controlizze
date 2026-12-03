import type { ComponentProps } from 'react'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { TransactionStatus } from '@/interfaces/transaction'

const types: { value: TransactionStatus; label: string }[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'paid', label: 'Paid' },
  { value: 'canceled', label: 'Canceled' },
]

interface StatusSelectProps extends ComponentProps<typeof Select> {
  className?: string
  includeAll?: boolean
}

export function StatusSelect({
  className,
  includeAll = false,
  ...props
}: StatusSelectProps) {
  return (
    <Select {...props}>
      <SelectTrigger className={className}>
        <SelectValue
          placeholder={includeAll ? 'All statuses' : 'Select status'}
        />
      </SelectTrigger>

      <SelectContent position="popper">
        <SelectGroup>
          {includeAll && <SelectItem value="all">All statuses</SelectItem>}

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
