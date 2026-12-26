'use client'

import { type ComponentProps, useId } from 'react'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

const colors: { value: string; label: string }[] = [
  { value: 'var(--chart-1)', label: 'Red' },
  { value: 'var(--chart-2)', label: 'Orange' },
  { value: 'var(--chart-3)', label: 'Peach' },
  { value: 'var(--chart-4)', label: 'Brown' },
  { value: 'var(--chart-5)', label: 'Amber' },
  { value: 'var(--chart-6)', label: 'Yellow' },
  { value: 'var(--chart-7)', label: 'Lime' },
  { value: 'var(--chart-8)', label: 'Green' },
  { value: 'var(--chart-9)', label: 'Emerald' },
  { value: 'var(--chart-10)', label: 'Mint' },
  { value: 'var(--chart-11)', label: 'Teal' },
  { value: 'var(--chart-12)', label: 'Cyan' },
  { value: 'var(--chart-13)', label: 'Sky' },
  { value: 'var(--chart-14)', label: 'Blue' },
  { value: 'var(--chart-15)', label: 'Indigo' },
  { value: 'var(--chart-16)', label: 'Violet' },
  { value: 'var(--chart-17)', label: 'Purple' },
  { value: 'var(--chart-18)', label: 'Fuchsia' },
  { value: 'var(--chart-19)', label: 'Pink' },
  { value: 'var(--chart-20)', label: 'Rose' },
]

interface ColorPickerProps extends ComponentProps<typeof RadioGroup> {}

export function ColorPicker({ className, ...props }: ColorPickerProps) {
  const id = useId()

  return (
    <RadioGroup
      className={cn('grid w-fit grid-cols-5 gap-3 sm:grid-cols-10', className)}
      {...props}
    >
      {colors.map(({ value, label }) => (
        <Tooltip key={value}>
          <TooltipTrigger asChild>
            <RadioGroupItem
              id={`${id}-${label}`}
              value={value}
              aria-label={label}
              style={{ backgroundColor: value }}
              className={cn(
                'size-6 cursor-pointer rounded-full border-0 shadow-none',
                'transition-transform hover:scale-110',
                'after:-inset-1',
                'focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-solid focus-visible:outline-ring',
                'aria-checked:ring-2',
                'aria-checked:ring-muted-foreground',
                'aria-checked:ring-offset-2',
                'aria-checked:ring-offset-background',
                '[&_svg]:hidden',
              )}
            />
          </TooltipTrigger>

          <TooltipContent>{label}</TooltipContent>
        </Tooltip>
      ))}
    </RadioGroup>
  )
}
