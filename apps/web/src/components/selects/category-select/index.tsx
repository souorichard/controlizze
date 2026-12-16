'use client'

import { useQuery } from '@tanstack/react-query'
import type { ComponentProps } from 'react'
import { useOrg } from '@/hooks/use-org'
import { getCategoryPage } from '@/http/categories/get-category-page'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../ui/select'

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
    queryKey: ['categories', org, 'options'],
    queryFn: async ({ signal }) => {
      const perPage = '50'
      const firstPage = await getCategoryPage(
        org,
        { page: '1', perPage },
        signal,
      )
      const categories = [...firstPage.categories]

      for (let page = 2; page <= firstPage.meta.totalPages; page += 1) {
        const nextPage = await getCategoryPage(
          org,
          { page: String(page), perPage },
          signal,
        )
        categories.push(...nextPage.categories)
      }

      return categories
    },
  })

  const isEmpty = data?.length === 0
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

          {data?.map((category) => (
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
