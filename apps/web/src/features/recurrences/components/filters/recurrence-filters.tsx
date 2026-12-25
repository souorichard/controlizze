'use client'

import { FilterX } from 'lucide-react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { CategorySelect } from '@/components/selects/category-select'
import { FrequencySelect } from '@/components/selects/frequency-select'
import { StatusSelect } from '@/components/selects/status-select'
import { TypeSelect } from '@/components/selects/type-select'
import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { useTitleFilter } from '@/hooks/use-title-filter'
import { getRecurrenceFilters } from '@/utils/filters'
import { RecurrenceTitleFilter } from './recurrence-title-filter'

export function RecurrenceFilters() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const filters = getRecurrenceFilters(searchParams)
  const { activeTitle, titleField, titleError, onSubmit, clearTitle } =
    useTitleFilter(pathname, searchParams)

  function handleFilterChange(
    key: 'type' | 'category' | 'status' | 'frequency',
    value: string,
  ) {
    if (value === (filters[key] ?? '')) return

    const params = new URLSearchParams(searchParams.toString())

    if (value) {
      params.set(key, value)
    } else {
      params.delete(key)
    }

    params.delete('page')

    const query = params.toString()

    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    })
  }

  const hasActiveFilters =
    Boolean(
      activeTitle ||
        filters.type ||
        filters.category ||
        filters.status ||
        filters.frequency,
    ) ||
    [searchParams.get('startDate'), searchParams.get('endDate')].some(
      (date) => date && date !== 'all',
    )

  function clearFilters() {
    clearTitle()
    router.replace(pathname, { scroll: false })
  }

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
      <div className="w-full grid grid-cols-2 gap-3 lg:flex lg:items-center">
        <form className="col-span-full lg:flex-1" onSubmit={onSubmit}>
          <RecurrenceTitleFilter {...titleField} error={titleError} />
        </form>

        <div className="col-span-1 lg:w-36 lg:shrink-0">
          <TypeSelect
            value={filters.type}
            onValueChange={(value) => handleFilterChange('type', value)}
            className="w-full"
            includeAll
          />
        </div>

        <div className="col-span-full order-4 lg:w-60 lg:shrink-0 lg:order-0">
          <CategorySelect
            value={filters.category}
            onValueChange={(value) => handleFilterChange('category', value)}
            className="w-full"
            includeAll
          />
        </div>

        <div className="col-span-1 lg:w-36 lg:shrink-0">
          <StatusSelect
            value={filters.status}
            onValueChange={(value) => handleFilterChange('status', value)}
            className="w-full"
            isRecurrence
            includeAll
          />
        </div>

        <div className="col-span-full lg:w-40 lg:shrink-0">
          <FrequencySelect
            value={filters.frequency}
            onValueChange={(value) => handleFilterChange('frequency', value)}
            className="w-full"
            includeAll
          />
        </div>
      </div>

      {hasActiveFilters && (
        <>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="hidden shrink-0 lg:flex"
                onClick={clearFilters}
              >
                <FilterX className="size-4" />
                <span className="sr-only">Clear filters</span>
              </Button>
            </TooltipTrigger>

            <TooltipContent>Clear filters</TooltipContent>
          </Tooltip>

          <Button
            type="button"
            variant="ghost"
            className="w-full shrink-0 lg:hidden"
            onClick={clearFilters}
          >
            <FilterX className="size-4" />
            Clear filters
          </Button>
        </>
      )}
    </div>
  )
}
