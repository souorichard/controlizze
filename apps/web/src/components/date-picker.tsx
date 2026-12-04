'use client'

import { CalendarDays, ChevronDown } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { Calendar } from '@/components/ui/calendar'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { dayjs } from '@/lib/dayjs'
import { cn } from '@/lib/utils'

interface DatePickerProps {
  placeholder?: string
  className?: string
  disableFuture?: boolean
  startAdornment?: ReactNode
  endAdornment?: ReactNode
  value?: string
  onValueChange: (value: string) => void
  disabled?: boolean
}

export function DatePicker({
  placeholder = 'Select date',
  className,
  disableFuture = true,
  startAdornment = <CalendarDays className="size-4 text-muted-foreground" />,
  endAdornment = (
    <ChevronDown className="size-4 text-muted-foreground transition-transform duration-200 group-data-[state=open]/date-picker:rotate-180" />
  ),
  value,
  onValueChange,
  disabled,
}: DatePickerProps) {
  const [open, setOpen] = useState(false)

  const today = dayjs().startOf('day').toDate()
  const date = value ? dayjs(value).toDate() : undefined

  const formattedDate = date ? dayjs(date).format('LL') : ''

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-slot="date-picker-trigger"
          className={cn(
            'group/date-picker flex h-9 w-full min-w-0 items-center gap-3 rounded-md border border-input bg-surface/60 px-3 text-left text-sm shadow-xs outline-none transition-[color,box-shadow]',
            'focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20',
            'disabled:pointer-events-none disabled:opacity-50',
            className,
          )}
          disabled={disabled}
        >
          {startAdornment && (
            <span className="flex shrink-0 items-center">{startAdornment}</span>
          )}

          <span
            className={cn(
              'min-w-0 flex-1 truncate',
              !date && 'text-muted-foreground',
            )}
          >
            {formattedDate || placeholder}
          </span>

          {endAdornment && (
            <span className="flex shrink-0 items-center">{endAdornment}</span>
          )}
        </button>
      </PopoverTrigger>

      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          defaultMonth={date ?? today}
          endMonth={disableFuture ? today : undefined}
          selected={date}
          onSelect={(date) => {
            onValueChange(date ? dayjs(date).toISOString() : '')
            setOpen(false)
          }}
          disabled={disableFuture ? { after: today } : undefined}
        />
      </PopoverContent>
    </Popover>
  )
}
