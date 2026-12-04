import { expect, test, vi } from 'vitest'
import { getCategories } from '@/http/categories/get-categories'
import { CategorySelect } from './index'

const { useQuery } = vi.hoisted(() => ({
  useQuery: vi.fn(
    (_options: {
      queryKey: readonly string[]
      queryFn: () => Promise<unknown>
    }) => ({}),
  ),
}))

vi.mock('@tanstack/react-query', () => ({ useQuery }))
vi.mock('@/hooks/use-org', () => ({ useOrg: () => 'workshop' }))
vi.mock('@/http/categories/get-categories', () => ({ getCategories: vi.fn() }))
vi.mock('@/utils/auth', () => ({ getCurrentOrg: async () => '[slug]' }))

test('requests categories for the same organization used in the query key', async () => {
  const response = {
    categories: [],
    meta: { page: 1, perPage: 10, total: 0, totalPages: 0 },
  }
  vi.mocked(getCategories).mockResolvedValue(response)

  CategorySelect({})
  const [{ queryKey, queryFn }] = useQuery.mock.calls[0]

  expect(queryKey).toEqual(['categories', 'workshop'])
  await expect(queryFn()).resolves.toEqual(response)
  expect(getCategories).toHaveBeenCalledExactlyOnceWith({ org: 'workshop' })
})
