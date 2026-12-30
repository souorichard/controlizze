'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useCallback, useEffect } from 'react'

interface UsePageRecoveryParams {
  page: number
  totalPages: number | undefined
  isFetching: boolean
}

export function usePageRecovery({
  page,
  totalPages,
  isFetching,
}: UsePageRecoveryParams) {
  const router = useRouter()
  const pathname = usePathname()
  const currentQuery = useSearchParams().toString()

  const lastPage =
    totalPages === undefined ? undefined : Math.max(1, totalPages)
  const isOutsidePageRange = lastPage !== undefined && page > lastPage

  const handlePageChange = useCallback(
    (nextPage: number) => {
      const params = new URLSearchParams(currentQuery)

      if (nextPage === 1) {
        params.delete('page')
      } else {
        params.set('page', String(nextPage))
      }

      const query = params.toString()
      router.replace(query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      })
    },
    [currentQuery, pathname, router],
  )

  useEffect(() => {
    if (isOutsidePageRange && !isFetching) handlePageChange(lastPage)
  }, [handlePageChange, isOutsidePageRange, isFetching, lastPage])

  return { handlePageChange, isOutsidePageRange }
}
