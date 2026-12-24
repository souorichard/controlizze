'use client'

import { FilterX } from 'lucide-react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { CategorySelect } from '@/components/selects/category-select'
import { StatusSelect } from '@/components/selects/status-select'
import { TypeSelect } from '@/components/selects/type-select'
import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { useTitleFilter } from '@/hooks/use-title-filter'
import { TransactionTitleFilter } from './transaction-title-filter'

export function TransactionFilters() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const { activeTitle, titleField, titleError, onSubmit, clearTitle } =
    useTitleFilter(pathname, searchParams)

  function handleFilterChange(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString())

    if (!value || (key !== 'category' && value === 'all')) {
      params.delete(key)
    } else {
      params.set(key, value)
    }

    params.delete('page')

    const query = params.toString()

    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    })
  }

  const hasActiveFilters =
    Boolean(activeTitle) ||
    ['type', 'category', 'status', 'startDate', 'endDate'].some((key) => {
      const value = searchParams.get(key)

      return Boolean(value && (key === 'category' || value !== 'all'))
    })

  function clearFilters() {
    clearTitle()
    router.replace(pathname, { scroll: false })
  }

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
      <div className="w-full grid grid-cols-2 gap-3 lg:flex lg:items-center">
        <form className="col-span-full lg:flex-1" onSubmit={onSubmit}>
          <TransactionTitleFilter {...titleField} error={titleError} />
        </form>

        <div className="col-span-1 lg:w-36 lg:shrink-0">
          <TypeSelect
            value={searchParams.get('type') ?? ''}
            onValueChange={(value) => handleFilterChange('type', value)}
            className="w-full"
            includeAll
          />
        </div>

        <div className="col-span-full order-4 lg:w-60 lg:shrink-0 lg:order-0">
          <CategorySelect
            value={searchParams.get('category') ?? ''}
            onValueChange={(value) => handleFilterChange('category', value)}
            className="w-full"
            includeAll
          />
        </div>

        <div className="col-span-1 lg:w-36 lg:shrink-0">
          <StatusSelect
            value={searchParams.get('status') ?? ''}
            onValueChange={(value) => handleFilterChange('status', value)}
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
