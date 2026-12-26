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

const allCategoriesValue = 'all-categories'
const slugPrefix = 'slug:'

export function CategorySelect({
  className,
  includeAll = false,
  value,
  onValueChange,
  disabled,
  ...props
}: CategorySelectProps) {
  const org = useOrg()

  const { data, isLoading, isError, isSuccess } = useQuery({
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

  const options = new Map<string, { name: string; color?: string }>()
  for (const { id, name, slug, color } of data ?? []) {
    if (includeAll && !slug.trim()) continue

    const optionValue = includeAll ? `${slugPrefix}${slug}` : id
    const existing = options.get(optionValue)
    options.set(
      optionValue,
      existing ? { name: `${existing.name} / ${name}` } : { name, color },
    )
  }

  const isDisabled =
    disabled || isLoading || isError || (!includeAll && options.size === 0)
  const filterValue = value ? `${slugPrefix}${value}` : allCategoriesValue
  const canClear = includeAll && value && !isDisabled && !!onValueChange
  const isCategoryUnavailable =
    includeAll && value && isSuccess && !options.has(filterValue)

  function handleFilterChange(optionValue: string) {
    onValueChange?.(
      optionValue === allCategoriesValue
        ? ''
        : optionValue.slice(slugPrefix.length),
    )
  }

  return (
    <Select
      value={includeAll ? filterValue : value}
      onValueChange={includeAll ? handleFilterChange : onValueChange}
      disabled={isDisabled}
      {...props}
    >
      <SelectTrigger
        className={className}
        disabled={isDisabled}
        onClear={canClear ? () => onValueChange?.('') : undefined}
      >
        <SelectValue
          placeholder={includeAll ? 'All categories' : 'Select category'}
        >
          {isCategoryUnavailable ? 'Category unavailable' : undefined}
        </SelectValue>
      </SelectTrigger>

      <SelectContent position="popper">
        <SelectGroup>
          {includeAll && (
            <SelectItem value={allCategoriesValue}>All categories</SelectItem>
          )}

          {Array.from(options, ([optionValue, { name, color }]) => (
            <SelectItem key={optionValue} value={optionValue}>
              {color && (
                <div
                  style={{ backgroundColor: color }}
                  className="size-2 shrink-0 rounded-full"
                />
              )}
              {name}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}
