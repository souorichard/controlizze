import { createElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, expect, test, vi } from 'vitest'
import { RecurrenceFilters } from '@/features/recurrences/components/filters/recurrence-filters'
import { TransactionFilters } from '@/features/transactions/components/filters/transaction-filters'

const { replace, usePathname, useSearchParams, categorySelect } = vi.hoisted(
  () => ({
    replace: vi.fn(),
    usePathname: vi.fn<() => string>(),
    useSearchParams: vi.fn<() => URLSearchParams>(),
    categorySelect: vi.fn(
      (_props: { value: string; onValueChange: (value: string) => void }) =>
        null,
    ),
  }),
)

vi.mock('next/navigation', () => ({
  usePathname,
  useRouter: () => ({ replace }),
  useSearchParams,
}))
vi.mock('@/components/selects/category-select', () => ({
  CategorySelect: categorySelect,
}))
vi.mock('@/components/ui/tooltip', () => ({
  Tooltip: ({ children }: { children: ReactNode }) => children,
  TooltipTrigger: ({ children }: { children: ReactNode }) => children,
  TooltipContent: () => null,
}))

beforeEach(() => {
  vi.clearAllMocks()
})

test.each([
  { domain: 'transactions', Filters: TransactionFilters },
  { domain: 'recurrences', Filters: RecurrenceFilters },
])('treats slug all as an active $domain category filter', ({
  domain,
  Filters,
}) => {
  const pathname = `/orgs/workshop/${domain}`
  usePathname.mockReturnValue(pathname)
  useSearchParams.mockReturnValue(
    new URLSearchParams('category=all&page=2&type=expense'),
  )
  const html = renderToStaticMarkup(createElement(Filters))
  const [[filter]] = categorySelect.mock.calls

  expect(html).toContain('Clear filters')
  expect(filter.value).toBe('all')

  filter.onValueChange('all')
  filter.onValueChange('')
  expect(replace.mock.calls).toEqual([
    [`${pathname}?category=all&type=expense`, { scroll: false }],
    [`${pathname}?type=expense`, { scroll: false }],
  ])
})
