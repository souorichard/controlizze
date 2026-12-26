import { ReadonlyURLSearchParams } from 'next/navigation'
import { Children, createElement, isValidElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  createFormControl,
  type FieldErrors,
  type UseFormProps,
} from 'react-hook-form'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { Button } from '@/components/ui/button'
import { RecurrenceFilters } from '@/features/recurrences/components/filters/recurrence-filters'
import { RecurrenceTitleFilter } from '@/features/recurrences/components/filters/recurrence-title-filter'
import { TransactionFilters } from '@/features/transactions/components/filters/transaction-filters'
import { TransactionTitleFilter } from '@/features/transactions/components/filters/transaction-title-filter'
import {
  getRecurrenceFilters,
  getTransactionFilters,
  hasActiveListFilters,
} from '@/utils/filters'

type TitleForm = { title: string }
type Effect = () => (() => void) | undefined

const {
  replace,
  usePathname,
  useSearchParams,
  useRef,
  useEffect,
  useForm,
  useDebouncedCallback,
} = vi.hoisted(() => ({
  replace: vi.fn(),
  usePathname: vi.fn<() => string>(),
  useSearchParams: vi.fn<() => ReadonlyURLSearchParams>(),
  useRef: vi.fn<(initial: unknown) => { current: unknown }>(),
  useEffect: vi.fn<(effect: Effect, deps: readonly unknown[]) => void>(),
  useForm: vi.fn(),
  useDebouncedCallback: vi.fn(),
}))

vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  usePathname,
  useRouter: () => ({ replace }),
  useSearchParams,
}))

vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react')>()),
  useRef,
  useEffect,
}))

vi.mock('react-hook-form', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react-hook-form')>()),
  useForm,
}))

vi.mock('use-debounce', () => ({ useDebouncedCallback }))

const states: { current: unknown }[] = []
const effects: { deps: readonly unknown[]; cleanup: ReturnType<Effect> }[] = []
let form: ReturnType<typeof createFormControl<TitleForm>> | undefined
let errors: FieldErrors<TitleForm>

beforeEach(() => {
  vi.clearAllMocks()
  vi.useFakeTimers()
  vi.stubGlobal('window', new EventTarget())
  form = undefined
  errors = {}
  states.length = 0
  effects.length = 0

  useRef.mockImplementation((initial) => {
    const index = useRef.mock.calls.length - 1
    states[index] ??= { current: initial }
    return states[index]
  })
  useForm.mockImplementation((options: UseFormProps<TitleForm>) => {
    if (!form) {
      form = createFormControl<TitleForm>(options)
      form.subscribe({
        formState: { errors: true },
        callback: (state) => {
          errors = state.errors ?? {}
        },
      })
    }
    return { ...form, formState: { errors } }
  })

  let submit: () => Promise<void>
  let timer: ReturnType<typeof setTimeout> | undefined
  function cancel() {
    clearTimeout(timer)
    timer = undefined
  }
  const debounce = Object.assign(
    () => {
      cancel()
      timer = setTimeout(() => {
        timer = undefined
        void submit()
      }, 500)
    },
    { cancel, isPending: () => timer !== undefined },
  )
  useDebouncedCallback.mockImplementation((callback, delay) => {
    expect(delay).toBe(500)
    submit = callback
    return debounce
  })
})

afterEach(() => {
  for (const effect of effects) effect.cleanup?.()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const domains = [
  {
    name: 'transactions',
    renderFilters(params: ReadonlyURLSearchParams) {
      const filters = getTransactionFilters(params)
      return TransactionFilters({
        filters,
        hasActiveFilters: hasActiveListFilters(filters),
      })
    },
    TitleFilter: TransactionTitleFilter,
  },
  {
    name: 'recurrences',
    renderFilters(params: ReadonlyURLSearchParams) {
      const filters = getRecurrenceFilters(params)
      return RecurrenceFilters({
        filters,
        hasActiveFilters: hasActiveListFilters(filters),
      })
    },
    TitleFilter: RecurrenceTitleFilter,
  },
]
type Domain = (typeof domains)[number]

interface ElementProps {
  children?: ReactNode
  error?: string
  name?: string
  type?: string
  onChange?: (event: {
    target: { name: string; value: string }
  }) => Promise<void>
  onSubmit?: (event: { preventDefault: () => void }) => void
  onClick?: () => void
}

function elements(node: ReactNode): React.ReactElement<ElementProps>[] {
  if (!isValidElement<ElementProps>(node)) return []
  return [node, ...Children.toArray(node.props.children).flatMap(elements)]
}

function render(domain: Domain, query: string) {
  const pathname = `/orgs/workshop/${domain.name}`
  const searchParams = new ReadonlyURLSearchParams(query)
  usePathname.mockReturnValue(pathname)
  useSearchParams.mockReturnValue(searchParams)
  function renderTree() {
    useRef.mockClear()
    useEffect.mockClear()
    return domain.renderFilters(searchParams)
  }

  let root = renderTree()
  let ranEffects = false
  useEffect.mock.calls.forEach(([effect, deps], index) => {
    const previous = effects[index]
    if (
      previous &&
      deps.every((value, i) => Object.is(value, previous.deps[i]))
    )
      return
    previous?.cleanup?.()
    effects[index] = { deps, cleanup: effect() }
    ranEffects = true
  })
  if (ranEffects) root = renderTree()

  const searchForm = elements(root).find(({ type }) => type === 'form')
  const field = elements(searchForm).find(
    ({ type }) => type === domain.TitleFilter,
  )
  if (!searchForm?.props.onSubmit || !field?.props.onChange) {
    throw new Error('Expected a form containing the title filter')
  }

  return {
    pathname,
    change: field.props.onChange,
    error: field.props.error,
    enter: searchForm.props.onSubmit,
    clearButtons: elements(root).filter(({ type }) => type === Button),
  }
}

test.each(
  domains,
)('$name ignores invalid and equivalent edits without navigating', async (domain) => {
  const query = 'title=Office&page=3&perPage=20'
  const initial = render(domain, query)

  for (const [value, error] of [
    ['  ', 'Title cannot contain only spaces'],
    [' ab ', 'Enter at least 3 characters to search'],
    ['  Office  ', undefined],
  ] as const) {
    await initial.change({ target: { name: 'title', value } })
    await vi.advanceTimersByTimeAsync(500)

    expect(render(domain, query).error).toBe(error)
    expect(replace).not.toHaveBeenCalled()
  }
})

test.each(
  domains,
)('$name normalizes the search and clears the title independently', async (domain) => {
  const { change, pathname } = render(
    domain,
    'title=Office&page=3&perPage=20&category=services',
  )

  await change({ target: { name: 'title', value: '  Office  supplies  ' } })
  await vi.advanceTimersByTimeAsync(499)
  expect(replace).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(1)
  expect(replace).toHaveBeenCalledExactlyOnceWith(
    `${pathname}?title=Office++supplies&perPage=20&category=services`,
    { scroll: false },
  )

  const next = render(
    domain,
    'title=Office++supplies&perPage=20&category=services',
  )
  expect(form?.getValues('title')).toBe('Office  supplies')
  await next.change({ target: { name: 'title', value: '' } })
  await vi.advanceTimersByTimeAsync(500)
  expect(replace).toHaveBeenLastCalledWith(
    `${pathname}?perPage=20&category=services`,
    { scroll: false },
  )
})

test.each(
  domains,
)('$name submits the literal title all just once on Enter', async (domain) => {
  const { change, enter, pathname } = render(domain, 'page=4&category=services')

  await change({ target: { name: 'title', value: 'all' } })
  const preventDefault = vi.fn()
  enter({ preventDefault })
  await vi.advanceTimersByTimeAsync(0)

  expect(preventDefault).toHaveBeenCalledOnce()
  expect(replace).toHaveBeenCalledExactlyOnceWith(
    `${pathname}?category=services&title=all`,
    { scroll: false },
  )

  await vi.advanceTimersByTimeAsync(500)
  expect(replace).toHaveBeenCalledOnce()
  expect(render(domain, 'title=all').clearButtons).toHaveLength(2)
})

test.each(
  domains,
)('$name keeps a draft inactive until it reaches the URL', async (domain) => {
  const query = 'page=2&perPage=20'
  await render(domain, query).change({
    target: { name: 'title', value: 'all' },
  })
  await vi.advanceTimersByTimeAsync(499)
  expect(render(domain, query).clearButtons).toHaveLength(0)
  expect(replace).not.toHaveBeenCalled()

  await vi.advanceTimersByTimeAsync(1)
  expect(replace).toHaveBeenCalledOnce()
  expect(render(domain, query).clearButtons).toHaveLength(0)
  expect(render(domain, 'perPage=20&title=all').clearButtons).toHaveLength(2)
})

test.each(
  domains,
)('$name preserves new input when its earlier search reaches the URL', async (domain) => {
  const { change, pathname } = render(domain, 'page=4&category=services')

  await change({ target: { name: 'title', value: 'Office' } })
  await vi.advanceTimersByTimeAsync(500)
  await change({ target: { name: 'title', value: '  Supplies  ' } })
  await vi.advanceTimersByTimeAsync(150)

  render(domain, 'category=services&title=Office')
  expect(form?.getValues('title')).toBe('  Supplies  ')
  expect(replace).toHaveBeenCalledOnce()

  await vi.advanceTimersByTimeAsync(350)
  expect(replace).toHaveBeenCalledTimes(2)
  expect(replace).toHaveBeenLastCalledWith(
    `${pathname}?category=services&title=Supplies`,
    { scroll: false },
  )
})

test.each(
  domains,
)('$name clears the draft, errors and pending timer before the URL changes', async (domain) => {
  const query = 'category=services&page=4'
  const { change, pathname } = render(domain, query)
  await change({ target: { name: 'title', value: 'ab' } })
  await vi.advanceTimersByTimeAsync(500)
  expect(render(domain, query).error).toBe(
    'Enter at least 3 characters to search',
  )

  await change({ target: { name: 'title', value: 'Office' } })
  const [desktop, mobile] = render(domain, query).clearButtons
  expect(desktop.props.type).toBe('button')
  expect(mobile.props.type).toBe('button')
  mobile.props.onClick?.()

  expect(form?.getValues('title')).toBe('')
  expect(render(domain, query).error).toBeUndefined()
  await vi.advanceTimersByTimeAsync(500)
  expect(replace).toHaveBeenCalledExactlyOnceWith(pathname, { scroll: false })
})

test.each(
  domains,
)('$name discards pending edits when navigating backward or forward', async (domain) => {
  const { change } = render(domain, 'title=Office&page=4')
  await change({ target: { name: 'title', value: 'Supplies' } })

  window.dispatchEvent(new Event('popstate'))
  render(domain, 'title=Office&page=2')
  await vi.advanceTimersByTimeAsync(500)
  expect(form?.getValues('title')).toBe('Office')
  expect(replace).not.toHaveBeenCalled()

  window.dispatchEvent(new Event('popstate'))
  render(domain, 'title=Newspaper&page=4')
  expect(form?.getValues('title')).toBe('Newspaper')
  expect(replace).not.toHaveBeenCalled()
})

test('treats a history entry as external even when it matches a pending search', async () => {
  const domain = domains[0]
  const { change } = render(domain, 'title=Office')
  await change({ target: { name: 'title', value: 'Supplies' } })
  await vi.advanceTimersByTimeAsync(500)
  await change({ target: { name: 'title', value: 'Newspaper' } })

  window.dispatchEvent(new Event('popstate'))
  render(domain, 'title=Supplies')
  expect(form?.getValues('title')).toBe('Supplies')

  await vi.advanceTimersByTimeAsync(500)
  expect(replace).toHaveBeenCalledOnce()
})

test.each(domains)('$name associates the validation message with the input', ({
  name,
  TitleFilter,
}) => {
  const message = 'Title cannot contain only spaces'
  const markup = renderToStaticMarkup(
    createElement(TitleFilter, { error: message }),
  )
  const description = /aria-describedby="([^"]+)"/.exec(markup)?.[1]

  expect(markup).toContain(`aria-label="Search ${name}"`)
  expect(markup).toContain(`placeholder="Search ${name}..."`)
  expect(markup).toContain('aria-invalid="true"')
  expect(description).toBeDefined()
  expect(markup).toContain(`id="${description}"`)
  expect(markup).toContain(message)
})

test('shows both clear buttons when frequency is the only recurrence filter', () => {
  const { clearButtons, pathname } = render(domains[1], 'frequency=monthly')
  expect(clearButtons).toHaveLength(2)
  clearButtons[0].props.onClick?.()
  expect(replace).toHaveBeenCalledExactlyOnceWith(pathname, { scroll: false })
})
