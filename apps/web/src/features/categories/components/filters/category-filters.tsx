'use client'

import { FilterX } from 'lucide-react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { CategoryNameFilter } from './category-name-filter'

export function CategoryFilters() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  function handleFilterChange(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString())

    if (!value || value === 'all') {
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

  const hasActiveFilters = ['name'].some((key) => {
    const value = searchParams.get(key)

    return Boolean(value && value !== 'all')
  })

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
      <div className="w-full grid grid-cols-2 gap-3 lg:flex lg:items-center">
        <div className="col-span-full lg:flex-1">
          <CategoryNameFilter
            value={searchParams.get('name') ?? ''}
            onValueChange={(value) => handleFilterChange('name', value)}
          />
        </div>
      </div>

      {hasActiveFilters && (
        <>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                size="icon"
                variant="ghost"
                className="hidden shrink-0 lg:flex"
                onClick={() => router.replace(pathname, { scroll: false })}
              >
                <FilterX className="size-4" />
                <span className="sr-only">Clear filters</span>
              </Button>
            </TooltipTrigger>

            <TooltipContent>Clear filters</TooltipContent>
          </Tooltip>

          <Button
            variant="ghost"
            className="w-full shrink-0 lg:hidden"
            onClick={() => router.replace(pathname, { scroll: false })}
          >
            <FilterX className="size-4" />
            Clear filters
          </Button>
        </>
      )}
    </div>
  )
}
