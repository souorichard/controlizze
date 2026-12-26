import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test, vi } from 'vitest'
import type { Recurrence } from '@/interfaces/recurrence'
import { RecurrenceList } from './recurrence-list'

vi.mock('./recurrence-actions', () => ({
  RecurrenceActions: ({ author }: { author: Recurrence['owner'] }) =>
    createElement('button', { type: 'button' }, author?.name ?? 'No author'),
}))

const currentUserId = 'member'
test.each([
  [false, 'No recurrences yet'],
  [true, 'No recurrences found'],
])('shows the recurrences empty state with hasActiveFilters=%s', (hasActiveFilters, message) => {
  const html = renderToStaticMarkup(
    createElement(RecurrenceList, {
      canManageRecurrences: false,
      currentUserId,
      recurrences: [],
      hasActiveFilters,
    }),
  )
  expect(html).toContain(message)
  expect(html).not.toContain('Something went wrong')
  expect(html).not.toContain('Try again')
})

test('offers the individual recurrences retry only in the error state', () => {
  const props = {
    canManageRecurrences: false,
    currentUserId,
    recurrences: [],
    hasActiveFilters: true,
    onRetry: vi.fn(),
  }
  const error = renderToStaticMarkup(
    createElement(RecurrenceList, { ...props, isError: true }),
  )
  const retrying = renderToStaticMarkup(
    createElement(RecurrenceList, {
      ...props,
      isError: true,
      isRetrying: true,
    }),
  )
  const loading = renderToStaticMarkup(
    createElement(RecurrenceList, { ...props, isLoading: true }),
  )
  expect(error).toContain('Something went wrong')
  expect(error).toContain('Try again')
  expect(error).not.toContain('No recurrences found')
  expect(retrying).toMatch(/<button[^>]* disabled=""/)
  expect(loading).not.toContain('Try again')
  expect(loading).not.toContain('No recurrences found')
})

const owned: Recurrence = {
  id: 'monthly-office',
  title: 'Monthly office rent',
  description: null,
  type: 'expense',
  category: null,
  amount: 120,
  status: 'active',
  frequency: 'monthly',
  interval: 1,
  startDate: '2026-12-01T12:00:00.000Z',
  endDate: null,
  nextExecutionDate: '2027-01-01T12:00:00.000Z',
  lastGeneratedAt: null,
  isScheduleEnded: false,
  owner: { id: currentUserId, name: 'Morgan', avatarUrl: null },
  createdAt: '2026-12-01T12:00:00.000Z',
}

test.each([
  { category: null, label: 'Uncategorized', color: '#6b7280' },
  {
    category: { id: 'mint', name: 'Mint', color: 'var(--chart-10)' },
    label: 'Mint',
    color: 'var(--chart-10)',
  },
  {
    category: { id: 'services', name: 'Services', color: 'var(--chart-20)' },
    label: 'Services',
    color: 'var(--chart-20)',
  },
])('renders the Recurrence category indicator for $label', ({
  category,
  label,
  color,
}) => {
  const html = renderToStaticMarkup(
    createElement(RecurrenceList, {
      canManageRecurrences: false,
      currentUserId,
      recurrences: [{ ...owned, category }],
    }),
  )

  expect(html).toContain(`>${label}</p>`)
  expect(html).toContain(`style="background-color:${color}"`)
})

test.each([
  true,
  false,
])('sets recurrence actions and loading cells with canManageRecurrences=%s', (canManageRecurrences) => {
  const props = { currentUserId, canManageRecurrences }
  const html = renderToStaticMarkup(
    createElement(RecurrenceList, {
      ...props,
      recurrences: [
        owned,
        { ...owned, id: 'legacy', title: 'Legacy plan', owner: null },
        {
          ...owned,
          id: 'other',
          title: 'Shared plan',
          owner: { id: 'other-user', name: 'Riley', avatarUrl: null },
        },
      ],
    }),
  )
  const loading = renderToStaticMarkup(
    createElement(RecurrenceList, {
      ...props,
      recurrences: undefined,
      isLoading: true,
    }),
  )

  for (const title of ['Monthly office rent', 'Legacy plan', 'Shared plan']) {
    expect(html).toContain(title)
  }
  expect(html.match(/data-slot="list-item-actions"/g)).toHaveLength(3)
  expect(loading.match(/data-slot="list-item-actions"/g)).toHaveLength(10)
  expect(loading).not.toContain('<button')
  expect(loading.includes('size-9 rounded-md')).toBe(canManageRecurrences)
  if (canManageRecurrences) {
    expect(html.match(/<button\b/g)).toHaveLength(3)
    expect(html).toContain('>Morgan</button>')
    expect(html).toContain('>Riley</button>')
    expect(html).toContain('>No author</button>')
  } else {
    expect(
      html.match(/data-slot="list-item-actions"[^>]*><\/div>/g),
    ).toHaveLength(3)
    expect(html).not.toMatch(/<button\b|<a\b|tabindex=/i)
  }
})
