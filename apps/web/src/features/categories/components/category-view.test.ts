import { type ComponentProps, createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, expect, test, vi } from 'vitest'
import { getCategoryPage } from '@/http/categories/get-category-page'
import type { CategoryGrid } from './category-grid'
import { CategoryView } from './category-view'

const { useQuery, useSearchParams, router, grid, filtersBar } = vi.hoisted(
  () => ({
    useQuery:
      vi.fn<
        (options: {
          queryKey: readonly unknown[]
          queryFn: (context: { signal: AbortSignal }) => Promise<unknown>
        }) => unknown
      >(),
    useSearchParams: vi.fn<() => URLSearchParams>(),
    router: { replace: vi.fn() },
    grid: vi.fn<(props: ComponentProps<typeof CategoryGrid>) => null>(
      () => null,
    ),
    filtersBar: vi.fn<
      (props: { activeName: string; hasActiveFilters: boolean }) => null
    >(() => null),
  }),
)

vi.mock('@tanstack/react-query', () => ({ useQuery }))
vi.mock('next/navigation', () => ({
  usePathname: () => '/orgs/workshop/categories',
  useRouter: () => router,
  useSearchParams,
}))
vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react')>()),
  useEffect: (effect: () => void) => effect(),
}))
vi.mock('@/hooks/use-org', () => ({ useOrg: () => 'workshop' }))
vi.mock('./category-grid', () => ({ CategoryGrid: grid }))
vi.mock('./filters/category-filters', () => ({ CategoryFilters: filtersBar }))
vi.mock('@/http/categories/get-category-page', () => ({
  getCategoryPage: vi.fn(),
}))

const fresh = {
  data: {
    categories: [],
    meta: { page: 3, perPage: 12, total: 24, totalPages: 2 },
  },
  isSuccess: true,
  isLoading: false,
  isFetching: false,
  isError: false,
  isStale: false,
  isPlaceholderData: false,
}

beforeEach(() => {
  vi.clearAllMocks()
  useSearchParams.mockReturnValue(
    new URLSearchParams('page=3&perPage=12&name=Office&source=menu'),
  )
})

function render() {
  return renderToStaticMarkup(
    createElement(CategoryView, {
      canManageCategories: false,
      currentUserId: 'member',
    }),
  )
}

test('uses the category list filters in both the cache key and the request', async () => {
  const filters = { page: '2', perPage: '12', name: 'Office' }
  const response = {
    categories: [],
    meta: { page: 2, perPage: 12, total: 12, totalPages: 1 },
  }
  useSearchParams.mockReturnValue(
    new URLSearchParams('page=02&perPage=invalid&name=+Office+'),
  )
  useQuery.mockReturnValueOnce({})
  vi.mocked(getCategoryPage).mockResolvedValueOnce(response)

  render()
  const [{ queryKey, queryFn }] = useQuery.mock.calls[0]
  const { signal } = new AbortController()

  expect(queryKey).toEqual(['categories', 'workshop', filters])
  await expect(queryFn({ signal })).resolves.toEqual(response)
  expect(getCategoryPage).toHaveBeenCalledExactlyOnceWith(
    'workshop',
    filters,
    signal,
  )
})

test('recovers after a refetch empties the last page, hiding the empty state until navigation', () => {
  useQuery.mockReturnValueOnce({
    ...fresh,
    data: {
      categories: [{ id: 'last-category' }],
      meta: { ...fresh.data.meta, total: 25, totalPages: 3 },
    },
  })
  render()
  expect(router.replace).not.toHaveBeenCalled()
  expect(grid.mock.lastCall?.[0].isLoading).toBe(false)

  useQuery.mockReturnValueOnce(fresh)
  expect(render()).not.toContain('Pagination')
  expect(router.replace).toHaveBeenCalledExactlyOnceWith(
    '/orgs/workshop/categories?page=2&perPage=12&name=Office&source=menu',
    { scroll: false },
  )
  expect(grid.mock.lastCall?.[0].isLoading).toBe(true)
})

test('removes page when there are no matches and shows the filtered empty state on the first page', () => {
  const empty = { ...fresh.data.meta, total: 0, totalPages: 0 }
  useQuery.mockReturnValueOnce({
    ...fresh,
    data: { categories: [], meta: empty },
  })
  render()
  expect(router.replace).toHaveBeenCalledExactlyOnceWith(
    '/orgs/workshop/categories?perPage=12&name=Office&source=menu',
    { scroll: false },
  )
  expect(grid.mock.lastCall?.[0].isLoading).toBe(true)

  useSearchParams.mockReturnValueOnce(
    new URLSearchParams('perPage=12&name=Office&source=menu'),
  )
  useQuery.mockReturnValueOnce({
    ...fresh,
    data: { categories: [], meta: { ...empty, page: 1 } },
  })
  render()
  expect(router.replace).toHaveBeenCalledOnce()
  expect(grid.mock.lastCall?.[0]).toMatchObject({
    isLoading: false,
    hasActiveFilters: true,
  })
})

test.each([
  {
    state: 'loading',
    result: { isLoading: true, isSuccess: false, data: undefined },
  },
  { state: 'refetching', result: { isFetching: true } },
  { state: 'failed', result: { isError: true, isSuccess: false } },
  { state: 'stale', result: { isStale: true } },
  { state: 'placeholder', result: { isPlaceholderData: true } },
  {
    state: 'from another page',
    result: { data: { ...fresh.data, meta: { ...fresh.data.meta, page: 2 } } },
  },
  {
    state: 'from another page size',
    result: {
      data: { ...fresh.data, meta: { ...fresh.data.meta, perPage: 10 } },
    },
  },
  {
    state: 'nonempty despite the count',
    result: { data: { ...fresh.data, categories: [{ id: 'category' }] } },
  },
])('does not navigate with a $state query result', ({ result }) => {
  useQuery.mockReturnValueOnce({ ...fresh, ...result })
  render()
  expect(router.replace).not.toHaveBeenCalled()
})

test('shares the applied filter state, uses the requested skeleton count and retries the current query', () => {
  const refetch = vi.fn()
  useSearchParams.mockReturnValueOnce(
    new URLSearchParams('perPage=24&name=all'),
  )
  useQuery.mockReturnValueOnce({ isSuccess: false, isError: true, refetch })
  render()
  expect(filtersBar.mock.lastCall?.[0]).toEqual({
    activeName: 'all',
    hasActiveFilters: true,
  })
  expect(grid.mock.lastCall?.[0]).toMatchObject({
    hasActiveFilters: true,
    skeletonCount: 24,
  })
  grid.mock.lastCall?.[0].onRetry?.()
  expect(refetch).toHaveBeenCalledExactlyOnceWith({ cancelRefetch: false })
})
