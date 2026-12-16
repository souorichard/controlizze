import { beforeEach, expect, test, vi } from 'vitest'
import { getCategoryPage } from '@/http/categories/get-category-page'
import type { Category } from '@/interfaces/category'
import { CategorySelect } from './index'

const { useQuery } = vi.hoisted(() => ({
  useQuery: vi.fn(
    (_options: {
      queryKey: readonly string[]
      queryFn: (context: { signal: AbortSignal }) => Promise<unknown>
    }) => ({}),
  ),
}))

vi.mock('@tanstack/react-query', () => ({ useQuery }))
vi.mock('@/hooks/use-org', () => ({ useOrg: () => 'workshop' }))
vi.mock('@/http/categories/get-category-page', () => ({
  getCategoryPage: vi.fn(),
}))

beforeEach(() => {
  useQuery.mockClear()
  vi.mocked(getCategoryPage).mockReset()
})

test('uses a separate query for all categories of the selected organization', async () => {
  vi.mocked(getCategoryPage).mockResolvedValueOnce({
    categories: [],
    meta: { page: 1, perPage: 50, total: 0, totalPages: 0 },
  })

  CategorySelect({})
  const [{ queryKey, queryFn }] = useQuery.mock.calls[0]
  const { signal } = new AbortController()

  expect(queryKey).toEqual(['categories', 'workshop', 'options'])
  await expect(queryFn({ signal })).resolves.toEqual([])
  expect(getCategoryPage).toHaveBeenCalledExactlyOnceWith(
    'workshop',
    { page: '1', perPage: '50' },
    signal,
  )
})

test('includes categories from every API page without applying a name filter', async () => {
  const categories: Category[] = Array.from({ length: 101 }, (_, index) => ({
    id: String(index),
    name: `Category ${index}`,
    slug: `category-${index}`,
    color: '#ffffff',
    transactionsCount: 0,
    incomesCount: 0,
    expensesCount: 0,
    isLastUsed: false,
    owner: { id: 'user', name: null, avatarUrl: null },
    createdAt: '2026-12-01T00:00:00.000Z',
  }))
  vi.mocked(getCategoryPage).mockImplementation(async (_, { page }) => {
    const pageNumber = Number(page)
    return {
      categories: categories.slice((pageNumber - 1) * 50, pageNumber * 50),
      meta: { page: pageNumber, perPage: 50, total: 101, totalPages: 3 },
    }
  })

  CategorySelect({ includeAll: true })
  const [{ queryFn }] = useQuery.mock.calls[0]
  const { signal } = new AbortController()

  await expect(queryFn({ signal })).resolves.toEqual(categories)
  expect(getCategoryPage).toHaveBeenCalledTimes(3)
  for (const page of [1, 2, 3]) {
    expect(getCategoryPage).toHaveBeenNthCalledWith(
      page,
      'workshop',
      { page: String(page), perPage: '50' },
      signal,
    )
  }
})
