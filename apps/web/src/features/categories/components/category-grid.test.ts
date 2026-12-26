import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test, vi } from 'vitest'
import type { Category } from '@/interfaces/category'
import { CategoryGrid } from './category-grid'

vi.mock('./category-actions', () => ({
  CategoryActions: ({
    author,
    currentUserId,
  }: {
    author: Category['owner']
    currentUserId: string
  }) =>
    createElement(
      'button',
      { type: 'button' },
      author?.id === currentUserId
        ? 'Own category actions'
        : 'Category actions',
    ),
}))

test.each([
  [false, 'No categories yet'],
  [true, 'No categories found'],
])('shows the categories empty state with hasActiveFilters=%s', (hasActiveFilters, message) => {
  const html = renderToStaticMarkup(
    createElement(CategoryGrid, {
      canManageCategories: false,
      currentUserId: 'member',
      categories: [],
      hasActiveFilters,
    }),
  )
  expect(html).toContain(message)
  expect(html).not.toContain('Something went wrong')
  expect(html).not.toContain('Try again')
})

test('offers the individual categories retry only in the error state', () => {
  const props = {
    canManageCategories: false,
    currentUserId: 'member',
    categories: [],
    hasActiveFilters: true,
    onRetry: vi.fn(),
  }
  const error = renderToStaticMarkup(
    createElement(CategoryGrid, { ...props, isError: true }),
  )
  const retrying = renderToStaticMarkup(
    createElement(CategoryGrid, { ...props, isError: true, isRetrying: true }),
  )
  const loading = renderToStaticMarkup(
    createElement(CategoryGrid, { ...props, isLoading: true }),
  )
  expect(error).toContain('Something went wrong')
  expect(error).toContain('Try again')
  expect(error).not.toContain('No categories found')
  expect(retrying).toMatch(/<button[^>]* disabled=""/)
  expect(loading).not.toContain('Try again')
  expect(loading).not.toContain('No categories found')
})

const category: Category = {
  id: 'office',
  name: 'Office supplies',
  slug: 'office-supplies',
  color: 'var(--color-chart-1)',
  transactionsCount: 2,
  incomesCount: 0,
  expensesCount: 2,
  isLastUsed: false,
  owner: { id: 'current', name: 'Morgan', avatarUrl: null },
  createdAt: '2026-12-01T12:00:00.000Z',
}

test.each([
  undefined,
  6,
  50,
])('uses the requested Category skeleton count %s', (skeletonCount) => {
  const html = renderToStaticMarkup(
    createElement(CategoryGrid, {
      canManageCategories: false,
      currentUserId: 'member',
      categories: undefined,
      isLoading: true,
      skeletonCount,
    }),
  )
  expect(html.match(/data-slot="category-card"/g)).toHaveLength(
    skeletonCount ?? 12,
  )
})

test.each([
  true,
  false,
])('keeps the category card and matches its loading header with canManageCategories=%s', (canManageCategories) => {
  const props = { currentUserId: 'current', canManageCategories }
  const html = renderToStaticMarkup(
    createElement(CategoryGrid, { ...props, categories: [category] }),
  )
  const loading = renderToStaticMarkup(
    createElement(CategoryGrid, {
      ...props,
      categories: undefined,
      isLoading: true,
    }),
  )

  expect(html).toContain('Office supplies')
  expect(html.includes('Own category actions')).toBe(canManageCategories)
  expect(html.includes('<button')).toBe(canManageCategories)
  expect(loading.includes('ml-auto size-7 shrink-0')).toBe(canManageCategories)
  expect(loading).not.toContain('<button')
  expect(html).toMatch(/data-slot="category-card-header"[^>]*min-h-15/)
  expect(loading).toMatch(/data-slot="category-card-header"[^>]*min-h-15/)
})
