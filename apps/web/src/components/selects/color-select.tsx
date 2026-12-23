import type { ComponentProps } from 'react'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const colors: { value: string; label: string }[] = [
  { value: 'var(--chart-1)', label: 'Indigo' },
  { value: 'var(--chart-2)', label: 'Amber' },
  { value: 'var(--chart-3)', label: 'Lime' },
  { value: 'var(--chart-4)', label: 'Teal' },
  { value: 'var(--chart-5)', label: 'Cyan' },
  { value: 'var(--chart-6)', label: 'Blue' },
  { value: 'var(--chart-7)', label: 'Purple' },
  { value: 'var(--chart-8)', label: 'Fuchsia' },
  { value: 'var(--chart-9)', label: 'Pink' },
  { value: 'var(--chart-10)', label: 'Slate' },
]

interface ColorSelectProps extends ComponentProps<typeof Select> {
  className?: string
  includeAll?: boolean
}

export function ColorSelect({
  className,
  includeAll = false,
  value,
  onValueChange,
  disabled,
  ...props
}: ColorSelectProps) {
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
        <SelectValue placeholder={includeAll ? 'All colors' : 'Select color'} />
      </SelectTrigger>

      <SelectContent position="popper">
        <SelectGroup>
          {includeAll && <SelectItem value="all">All colors</SelectItem>}

          {colors.map((color) => (
            <SelectItem key={color.value} value={color.value}>
              <div
                style={{ backgroundColor: color.value }}
                className="size-2 shrink-0 rounded-full"
              />
              {color.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}
