'use client'

import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react'
import { Button } from '@/components/ui/button'

interface PaginationProps {
  page: number
  perPage: number
  total: number
  onPageChange: (page: number) => void
}

export function Pagination({
  page,
  perPage,
  total,
  onPageChange,
}: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / perPage))

  const isFirstPage = page <= 1
  const isLastPage = page >= totalPages

  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-3">
      <span className="text-sm text-muted-foreground">
        {total} {total === 1 ? 'record' : 'records'}
      </span>

      <div className="flex items-center gap-4 sm:gap-6">
        <span className="text-sm font-medium whitespace-nowrap">
          Page {page} of {totalPages}
        </span>

        <nav aria-label="Pagination" className="flex items-center gap-2">
          <Button
            size="icon"
            variant="outline"
            className="hidden size-8 lg:inline-flex"
            onClick={() => onPageChange(1)}
            disabled={isFirstPage}
            aria-label="First page"
          >
            <ChevronsLeft className="size-4" />
          </Button>

          <Button
            size="icon"
            variant="outline"
            className="size-8"
            onClick={() => onPageChange(page - 1)}
            disabled={isFirstPage}
            aria-label="Previous page"
          >
            <ChevronLeft className="size-4" />
          </Button>

          <Button
            size="icon"
            variant="outline"
            className="size-8"
            onClick={() => onPageChange(page + 1)}
            disabled={isLastPage}
            aria-label="Next page"
          >
            <ChevronRight className="size-4" />
          </Button>

          <Button
            size="icon"
            variant="outline"
            className="hidden size-8 lg:inline-flex"
            onClick={() => onPageChange(totalPages)}
            disabled={isLastPage}
            aria-label="Last page"
          >
            <ChevronsRight className="size-4" />
          </Button>
        </nav>
      </div>
    </div>
  )
}
