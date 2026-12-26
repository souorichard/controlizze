import { expect, test, vi } from 'vitest'
import { getCategoryPage } from '@/http/categories/get-category-page'
import { CategoryView } from './category-view'

const { useQuery } = vi.hoisted(() => ({
  useQuery: vi.fn(
    (_options: {
      queryKey: readonly unknown[]
      queryFn: (context: { signal: AbortSignal }) => Promise<unknown>
    }) => ({}),
  ),
}))

vi.mock('@tanstack/react-query', () => ({ useQuery }))
vi.mock('next/navigation', () => ({
  usePathname: () => '/orgs/workshop/categories',
  useRouter: () => ({}),
  useSearchParams: () => new URLSearchParams('page=2&perPage=12&name=Office'),
}))
vi.mock('@/hooks/use-org', () => ({ useOrg: () => 'workshop' }))
vi.mock('./category-grid', () => ({ CategoryGrid: () => null }))
vi.mock('@/http/categories/get-category-page', () => ({
  getCategoryPage: vi.fn(),
}))

test('uses the category list filters in both the cache key and the request', async () => {
  const filters = { page: '2', perPage: '12', name: 'Office' }
  const response = {
    categories: [],
    meta: { page: 2, perPage: 12, total: 12, totalPages: 1 },
  }
  vi.mocked(getCategoryPage).mockResolvedValueOnce(response)

  CategoryView({ canManageCategories: false, currentUserId: 'member' })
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
