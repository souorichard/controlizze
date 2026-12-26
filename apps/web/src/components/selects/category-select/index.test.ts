import { createElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, expect, test, vi } from 'vitest'
import { getCategoryPage } from '@/http/categories/get-category-page'
import type { Category } from '@/interfaces/category'
import { CategorySelect } from './index'

const { useQuery, select, trigger, item } = vi.hoisted(() => ({
  useQuery: vi.fn(
    (_options: {
      queryKey: readonly string[]
      queryFn: (context: { signal: AbortSignal }) => Promise<unknown>
    }): {
      data?: Category[]
      isLoading?: boolean
      isError?: boolean
      isSuccess?: boolean
    } => ({}),
  ),
  select: vi.fn(
    (props: {
      value?: string
      disabled?: boolean
      onValueChange?: (value: string) => void
      children: ReactNode
    }) => props.children,
  ),
  trigger: vi.fn(
    (props: { onClear?: () => void; children?: ReactNode }) => props.children,
  ),
  item: vi.fn(
    (props: { value: string; children: ReactNode }) => props.children,
  ),
}))

vi.mock('@tanstack/react-query', () => ({ useQuery }))
vi.mock('@/hooks/use-org', () => ({ useOrg: () => 'workshop' }))
vi.mock('@/http/categories/get-category-page', () => ({
  getCategoryPage: vi.fn(),
}))
vi.mock('../../ui/select', () => ({
  Select: select,
  SelectTrigger: trigger,
  SelectValue: ({ children }: { children?: ReactNode }) => children,
  SelectContent: ({ children }: { children: ReactNode }) => children,
  SelectGroup: ({ children }: { children: ReactNode }) => children,
  SelectItem: item,
}))

beforeEach(() => {
  vi.clearAllMocks()
  useQuery.mockReset().mockReturnValue({})
  vi.mocked(getCategoryPage).mockReset()
})

const categories: Category[] = [
  ['550e8400-e29b-41d4-a716-446655440000', 'All', 'all'],
  ['550e8400-e29b-41d4-a716-446655440001', 'Coffee!', 'coffee'],
  ['550e8400-e29b-41d4-a716-446655440002', 'Coffee?', 'coffee'],
  ['550e8400-e29b-41d4-a716-446655440003', 'Legacy', ''],
].map(([id, name, slug]) => ({
  id,
  name,
  slug,
  color: '#fff',
  transactionsCount: 0,
  incomesCount: 0,
  expensesCount: 0,
  isLastUsed: false,
  owner: null,
  createdAt: '2026-12-01T00:00:00.000Z',
}))

test('groups matching slugs, excludes empty slugs and keeps All distinct', () => {
  useQuery.mockReturnValueOnce({ data: categories, isSuccess: true })
  const onValueChange = vi.fn()
  const html = renderToStaticMarkup(
    createElement(CategorySelect, {
      includeAll: true,
      value: 'all',
      onValueChange,
    }),
  )
  const [[control]] = select.mock.calls
  const [[button]] = trigger.mock.calls
  const values = item.mock.calls.map(([option]) => option.value)

  expect(values).toEqual(['all-categories', 'slug:all', 'slug:coffee'])
  expect(html).toContain('Coffee! / Coffee?')
  expect(html).not.toContain('Legacy')
  expect(html).not.toContain('Category unavailable')
  expect(control.value).toBe('slug:all')

  for (const value of values) control.onValueChange?.(value)
  button.onClear?.()
  expect(onValueChange.mock.calls).toEqual([[''], ['all'], ['coffee'], ['']])
})

test.each([
  { options: [] },
  { options: [categories[0]] },
])('keeps the unavailable slug active and clearable with options $options', ({
  options,
}) => {
  useQuery.mockReturnValueOnce({ data: options, isSuccess: true })
  const onValueChange = vi.fn()
  const html = renderToStaticMarkup(
    createElement(CategorySelect, {
      includeAll: true,
      value: 'deleted',
      onValueChange,
    }),
  )

  expect(html).toContain('Category unavailable')
  expect(select.mock.lastCall?.[0]).toMatchObject({
    value: 'slug:deleted',
    disabled: false,
  })
  expect(onValueChange).not.toHaveBeenCalled()
  trigger.mock.lastCall?.[0].onClear?.()
  expect(onValueChange).toHaveBeenCalledExactlyOnceWith('')
})

test.each([
  { isLoading: true },
  { isError: true, data: [] },
])('does not mark the category unavailable in state %j', (queryState) => {
  useQuery.mockReturnValueOnce(queryState)
  const html = renderToStaticMarkup(
    createElement(CategorySelect, { includeAll: true, value: 'old-slug' }),
  )

  expect(html).not.toContain('Category unavailable')
})

test('only marks missing slug filters unavailable', () => {
  useQuery.mockReturnValue({ data: [categories[2]], isSuccess: true })
  const matchingSlug = renderToStaticMarkup(
    createElement(CategorySelect, { includeAll: true, value: 'coffee' }),
  )
  const missingId = renderToStaticMarkup(
    createElement(CategorySelect, { value: categories[1].id }),
  )
  const defaultFilter = renderToStaticMarkup(
    createElement(CategorySelect, { includeAll: true }),
  )

  expect(matchingSlug).toContain('Coffee?')
  for (const html of [matchingSlug, missingId, defaultFilter]) {
    expect(html).not.toContain('Category unavailable')
  }
})

test('keeps the All categories option usable when no categories have valid slugs', () => {
  useQuery.mockReturnValueOnce({ data: [categories[3]] })
  renderToStaticMarkup(createElement(CategorySelect, { includeAll: true }))
  const [[control]] = select.mock.calls

  expect(control.disabled).toBe(false)
  expect(control.value).toBe('all-categories')
  expect(item.mock.calls.map(([option]) => option.value)).toEqual([
    'all-categories',
  ])
})

test('uses individual UUIDs for every form option, including legacy categories', () => {
  useQuery.mockReturnValueOnce({ data: categories })
  const onValueChange = vi.fn()
  const { id } = categories[3]
  const html = renderToStaticMarkup(
    createElement(CategorySelect, { value: id, onValueChange }),
  )
  const [[control]] = select.mock.calls

  expect(control.value).toBe(id)
  expect(item.mock.calls.map(([option]) => option.value)).toEqual(
    categories.map((category) => category.id),
  )
  expect(html).toContain('Legacy')
  control.onValueChange?.(id)
  expect(onValueChange).toHaveBeenCalledExactlyOnceWith(id)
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
