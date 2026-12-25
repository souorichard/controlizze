import { createElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, expect, test, vi } from 'vitest'
import { RecurrenceFilters } from '@/features/recurrences/components/filters/recurrence-filters'
import { TransactionFilters } from '@/features/transactions/components/filters/transaction-filters'

const { replace, usePathname, useSearchParams, categorySelect, select } =
  vi.hoisted(() => ({
    replace: vi.fn(),
    usePathname: vi.fn<() => string>(),
    useSearchParams: vi.fn<() => URLSearchParams>(),
    categorySelect: vi.fn(
      (_props: { value?: string; onValueChange: (value: string) => void }) =>
        null,
    ),
    select: vi.fn(
      (_props: { value?: string; onValueChange?: (value: string) => void }) =>
        null,
    ),
  }))

vi.mock('next/navigation', () => ({
  usePathname,
  useRouter: () => ({ replace }),
  useSearchParams,
}))
vi.mock('@/components/selects/category-select', () => ({
  CategorySelect: categorySelect,
}))
vi.mock('@/components/ui/select', () => ({
  Select: select,
  SelectContent: () => null,
  SelectGroup: () => null,
  SelectItem: () => null,
  SelectTrigger: () => null,
  SelectValue: () => null,
}))
vi.mock('@/components/ui/tooltip', () => ({
  Tooltip: ({ children }: { children: ReactNode }) => children,
  TooltipTrigger: ({ children }: { children: ReactNode }) => children,
  TooltipContent: () => null,
}))

beforeEach(() => {
  vi.clearAllMocks()
})

const domains = [
  {
    domain: 'transactions',
    Filters: TransactionFilters,
    status: 'paid',
    defaultValues: ['all-types', 'all-statuses'],
  },
  {
    domain: 'recurrences',
    Filters: RecurrenceFilters,
    status: 'active',
    defaultValues: ['all-types', 'all-statuses', 'all-frequencies'],
  },
]

test.each(domains)('treats slug all as an active $domain category filter', ({
  domain,
  Filters,
}) => {
  const pathname = `/orgs/workshop/${domain}`
  usePathname.mockReturnValue(pathname)
  useSearchParams.mockReturnValue(new URLSearchParams('page=2&type=expense'))
  renderToStaticMarkup(createElement(Filters))
  categorySelect.mock.lastCall?.[0].onValueChange('all')
  expect(replace).toHaveBeenCalledExactlyOnceWith(
    `${pathname}?type=expense&category=all`,
    { scroll: false },
  )

  replace.mockClear()
  useSearchParams.mockReturnValue(
    new URLSearchParams('category=all&page=2&type=expense'),
  )
  const html = renderToStaticMarkup(createElement(Filters))
  const filter = categorySelect.mock.lastCall?.[0]

  expect(html).toContain('Clear filters')
  expect(filter?.value).toBe('all')

  filter?.onValueChange('all')
  expect(replace).not.toHaveBeenCalled()

  filter?.onValueChange('')
  expect(replace).toHaveBeenCalledExactlyOnceWith(`${pathname}?type=expense`, {
    scroll: false,
  })
})

test.each(
  domains,
)('keeps default $domain selections inactive and in sync with the URL', ({
  domain,
  Filters,
  status,
  defaultValues,
}) => {
  usePathname.mockReturnValue(`/orgs/workshop/${domain}`)

  for (const query of ['', 'type=all&status=all&frequency=all&page=2']) {
    select.mockClear()
    useSearchParams.mockReturnValue(new URLSearchParams(query))
    const html = renderToStaticMarkup(createElement(Filters))

    expect(html).not.toContain('Clear filters')
    expect(select.mock.calls.map(([control]) => control.value)).toEqual(
      defaultValues,
    )
    for (const [control] of select.mock.calls) {
      if (control.value) control.onValueChange?.(control.value)
    }
    expect(replace).not.toHaveBeenCalled()
  }

  select.mockClear()
  useSearchParams.mockReturnValue(
    new URLSearchParams(
      `type=INCOME&status=${status.toUpperCase()}&frequency=MONTHLY`,
    ),
  )
  expect(renderToStaticMarkup(createElement(Filters))).toContain(
    'Clear filters',
  )
  const selectedValues =
    domain === 'recurrences'
      ? ['income', status, 'monthly']
      : ['income', status]
  expect(select.mock.calls.map(([control]) => control.value)).toEqual(
    selectedValues,
  )

  select.mockClear()
  useSearchParams.mockReturnValue(new URLSearchParams())
  expect(renderToStaticMarkup(createElement(Filters))).not.toContain(
    'Clear filters',
  )
  expect(select.mock.calls.map(([control]) => control.value)).toEqual(
    defaultValues,
  )
  expect(replace).not.toHaveBeenCalled()
})

test.each(
  domains,
)('changes only the selected $domain filter and resets pagination', ({
  domain,
  Filters,
  status,
  defaultValues,
}) => {
  const pathname = `/orgs/workshop/${domain}`
  usePathname.mockReturnValue(pathname)
  useSearchParams.mockReturnValue(
    new URLSearchParams(
      `type=EXPENSE&status=${status}&title=all&category=all&page=2&perPage=20`,
    ),
  )
  renderToStaticMarkup(createElement(Filters))
  const [[type]] = select.mock.calls

  type.onValueChange?.('expense')
  expect(replace).not.toHaveBeenCalled()

  type.onValueChange?.('income')
  expect(replace).toHaveBeenCalledExactlyOnceWith(
    `${pathname}?type=income&status=${status}&title=all&category=all&perPage=20`,
    { scroll: false },
  )

  replace.mockClear()
  type.onValueChange?.(defaultValues[0])
  expect(replace).toHaveBeenCalledExactlyOnceWith(
    `${pathname}?status=${status}&title=all&category=all&perPage=20`,
    { scroll: false },
  )
})

test.each(
  domains,
)('preserves date parameters when determining whether $domain filters are active', ({
  domain,
  Filters,
}) => {
  usePathname.mockReturnValue(`/orgs/workshop/${domain}`)
  useSearchParams.mockReturnValue(
    new URLSearchParams('startDate=all&endDate=all'),
  )
  expect(renderToStaticMarkup(createElement(Filters))).not.toContain(
    'Clear filters',
  )

  useSearchParams.mockReturnValue(new URLSearchParams('startDate=2026-12-01'))
  expect(renderToStaticMarkup(createElement(Filters))).toContain(
    'Clear filters',
  )
  expect(replace).not.toHaveBeenCalled()
})
