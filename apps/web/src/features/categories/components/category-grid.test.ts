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
