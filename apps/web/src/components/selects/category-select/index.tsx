'use client'

import { useQuery } from '@tanstack/react-query'
import type { ComponentProps } from 'react'
import { useOrg } from '@/hooks/use-org'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../ui/select'
import { getCategoriesAction } from './actions'

interface CategorySelectProps extends ComponentProps<typeof Select> {
  className?: string
  includeAll?: boolean
}

export function CategorySelect({
  className,
  includeAll = false,
  value,
  onValueChange,
  disabled,
  ...props
}: CategorySelectProps) {
  const org = useOrg()

  const { data, isLoading, isError } = useQuery({
    queryKey: ['categories', org],
    queryFn: () => getCategoriesAction(org),
  })

  const isEmpty = data?.categories.length === 0
  const isDisabled = disabled || isLoading || isError || isEmpty

  const canClear =
    includeAll && value && value !== 'all' && !isDisabled && !!onValueChange

  return (
    <Select
      value={value}
      onValueChange={onValueChange}
      disabled={isDisabled}
      {...props}
    >
      <SelectTrigger
        className={className}
        disabled={isDisabled}
        onClear={canClear ? () => onValueChange?.('all') : undefined}
      >
        <SelectValue
          placeholder={includeAll ? 'All categories' : 'Select category'}
        />
      </SelectTrigger>

      <SelectContent position="popper">
        <SelectGroup>
          {includeAll && <SelectItem value="all">All categories</SelectItem>}

          {data?.categories.map((category) => (
            <SelectItem
              key={category.id}
              value={includeAll ? category.slug : category.id}
            >
              <div
                style={{ backgroundColor: category.color }}
                className="size-2 shrink-0 rounded-full"
              />
              {category.name}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}
