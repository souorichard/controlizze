import { createElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, expect, test, vi } from 'vitest'
import { CategoryFilters } from './category-filters'

const { replace, useSearchParams, nameField, scheduleSubmit } = vi.hoisted(
  () => ({
    replace: vi.fn(),
    useSearchParams: vi.fn<() => URLSearchParams>(),
    nameField: vi.fn<
      (_props: {
        onChange: (event: {
          target: { name: string; value: string }
        }) => Promise<void>
      }) => null
    >(() => null),
    scheduleSubmit: vi.fn<(_submit: () => Promise<void>) => void>(),
  }),
)

vi.mock('next/navigation', () => ({
  usePathname: () => '/orgs/workshop/categories',
  useRouter: () => ({ replace }),
  useSearchParams,
}))
vi.mock('./category-name-filter', () => ({ CategoryNameFilter: nameField }))
vi.mock('use-debounce', () => ({
  useDebouncedCallback(submit: () => Promise<void>) {
    scheduleSubmit(submit)
    return Object.assign(vi.fn(), { cancel: vi.fn() })
  },
}))
vi.mock('@/components/ui/tooltip', () => ({
  Tooltip: ({ children }: { children: ReactNode }) => children,
  TooltipTrigger: ({ children }: { children: ReactNode }) => children,
  TooltipContent: () => null,
}))

beforeEach(() => {
  vi.clearAllMocks()
  useSearchParams.mockReturnValue(
    new URLSearchParams('name=Office&page=3&perPage=24'),
  )
})

async function submitName(value: string) {
  renderToStaticMarkup(createElement(CategoryFilters))
  const [[field]] = nameField.mock.calls
  const [[submit]] = scheduleSubmit.mock.calls
  await field.onChange({ target: { name: 'name', value } })
  await submit()
  return submit
}

test.each([
  '  ',
  ' ab ',
  '  Office ',
])('keeps the URL and page for input %j', async (input) => {
  await submitName(input)
  expect(replace).not.toHaveBeenCalled()
})

test('applies a changed search once, resets the page and preserves internal spaces', async () => {
  const submit = await submitName('  Office  supplies  ')
  await submit()

  expect(replace).toHaveBeenCalledExactlyOnceWith(
    '/orgs/workshop/categories?name=Office++supplies&perPage=24',
    { scroll: false },
  )
})

test('removes the name and resets the page when the search is cleared', async () => {
  await submitName('')
  expect(replace).toHaveBeenCalledExactlyOnceWith(
    '/orgs/workshop/categories?perPage=24',
    { scroll: false },
  )
})
