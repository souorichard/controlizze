import type { Role } from '@controlizze/rbac'
import { type ComponentProps, createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { CategoryView } from '@/features/categories/components/category-view'
import { RecurrenceView } from '@/features/recurrences/components/recurrence-view'
import { TransactionView } from '@/features/transactions/components/transaction-view'
import { getMembership } from '@/http/orgs/get-membership'
import CategoriesPage from './categories/page'
import RecurrencesPage from './recurrences/page'
import TransactionsPage from './transactions/page'

const { redirect } = vi.hoisted(() => ({
  redirect: vi.fn((destination: string) => {
    throw new Error(destination)
  }),
}))

vi.mock('next/navigation', () => ({ redirect }))
vi.mock('next/headers', () => ({ cookies: vi.fn() }))
vi.mock('next/link', () => ({
  default: (props: ComponentProps<'a'>) => createElement('a', props),
}))
vi.mock('@/http/orgs/get-membership', () => ({ getMembership: vi.fn() }))
vi.mock('@/http/users/get-account', () => ({ getAccount: vi.fn() }))
vi.mock('@/features/transactions/components/transaction-view', () => ({
  TransactionView: vi.fn(() => createElement('div', null, 'Transaction list')),
}))
vi.mock('@/features/recurrences/components/recurrence-view', () => ({
  RecurrenceView: vi.fn(() => createElement('div', null, 'Recurrence list')),
}))
vi.mock('@/features/categories/components/category-view', () => ({
  CategoryView: vi.fn(() => createElement('div', null, 'Category list')),
}))

const userId = '019b76c0-0000-7000-8000-000000000001'
const ownerId = '019b76c0-0000-7000-8000-000000000002'
const orgId = '019b76c0-0000-7000-8000-000000000003'
const params = { params: Promise.resolve({ slug: 'studio' }) }

beforeEach(() => {
  vi.clearAllMocks()
})

function mockMembership(role: Role, organizationOwner = ownerId) {
  vi.mocked(getMembership).mockResolvedValue({
    membership: { id: 'membership', role, userId, orgId },
    organization: { id: orgId, ownerId: organizationOwner, name: 'Studio' },
  })
}

describe.each([
  {
    section: 'transactions',
    label: 'New Transaction',
    Page: TransactionsPage,
    View: TransactionView,
  },
  {
    section: 'recurrences',
    label: 'New Recurrence',
    Page: RecurrencesPage,
    View: RecurrenceView,
  },
  {
    section: 'categories',
    label: 'New Category',
    Page: CategoriesPage,
    View: CategoryView,
  },
])('$section list page', ({ section, label, Page, View }) => {
  const createPath = `href="/orgs/studio/${section}/create"`

  test.each([
    { description: 'owner admin', organizationOwner: userId },
    { description: 'non-owner admin', organizationOwner: ownerId },
  ])('renders both create links for $description', async ({
    organizationOwner,
  }) => {
    mockMembership('admin', organizationOwner)
    const html = renderToStaticMarkup(await Page(params))

    expect(html.split(createPath)).toHaveLength(3)
    expect(html).toContain('md:hidden')
    expect(html).toContain('hidden md:inline-flex')
    expect(html).toContain(`class="sr-only">${label}`)
    expect(html).toContain(`<span>${label}</span>`)
    expect(vi.mocked(View).mock.calls[0]?.[0]).toEqual(
      section === 'transactions'
        ? { actor: { id: userId, role: 'admin' } }
        : section === 'recurrences'
          ? { canManageRecurrences: true, currentUserId: userId }
          : { canManageCategories: true, currentUserId: userId },
    )
    expect(getMembership).toHaveBeenCalledExactlyOnceWith('studio')
  })

  test('preserves Member reads and only includes authorized create links', async () => {
    mockMembership('member')
    const html = renderToStaticMarkup(await Page(params))

    if (section === 'transactions') {
      expect(html.split(createPath)).toHaveLength(3)
    } else {
      expect(html).not.toContain(createPath)
      expect(html).not.toContain(label)
    }
    expect(vi.mocked(View).mock.calls[0]?.[0]).toEqual(
      section === 'transactions'
        ? { actor: { id: userId, role: 'member' } }
        : section === 'recurrences'
          ? { canManageRecurrences: false, currentUserId: userId }
          : { canManageCategories: false, currentUserId: userId },
    )
    expect(redirect).not.toHaveBeenCalled()
  })

  test('redirects Billing before rendering the view or links', async () => {
    mockMembership('billing')

    await expect(Page(params)).rejects.toThrow('/orgs/studio')
    expect(redirect).toHaveBeenCalledExactlyOnceWith('/orgs/studio')
    expect(View).not.toHaveBeenCalled()
  })
})
