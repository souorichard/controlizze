'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { FilterX } from 'lucide-react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { useDebouncedCallback } from 'use-debounce'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { categoryNameFilterSchema } from '@/interfaces/category-filters'
import { CategoryNameFilter } from './category-name-filter'

const categoryFilterFormSchema = z.object({ name: categoryNameFilterSchema })

interface CategoryFiltersProps {
  activeName: string
  hasActiveFilters: boolean
}

export function CategoryFilters({
  activeName,
  hasActiveFilters,
}: CategoryFiltersProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const pendingName = useRef<string | null>(null)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(categoryFilterFormSchema),
    defaultValues: { name: activeName },
    shouldFocusError: false,
  })

  function applyName(name: string) {
    if (name === (pendingName.current ?? activeName)) return

    const params = new URLSearchParams(searchParams.toString())

    if (name) {
      params.set('name', name)
    } else {
      params.delete('name')
    }

    params.delete('page')

    const query = params.toString()
    pendingName.current = name

    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    })
  }

  const submit = handleSubmit(({ name }) => applyName(name))
  const submitAfterDelay = useDebouncedCallback(submit, 500)

  useEffect(() => {
    pendingName.current = null
    reset({ name: activeName })
    return () => submitAfterDelay.cancel()
  }, [activeName, reset, submitAfterDelay])

  function clearFilters() {
    submitAfterDelay.cancel()
    reset({ name: '' })
    applyName('')
  }

  return (
    <form
      className="flex flex-col gap-3 lg:flex-row lg:items-center"
      onSubmit={(event) => {
        submitAfterDelay.cancel()
        void submit(event)
      }}
    >
      <div className="w-full grid grid-cols-2 gap-3 lg:flex lg:items-center">
        <div className="col-span-full lg:flex-1">
          <CategoryNameFilter
            {...register('name', { onChange: () => submitAfterDelay() })}
            error={errors.name?.message}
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
    </form>
  )
}
