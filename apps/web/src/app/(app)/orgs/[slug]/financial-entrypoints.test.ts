import type { Role } from '@controlizze/rbac'
import ky from 'ky'
import { createElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { getCategory } from '@/http/categories/get-category'
import { getMembership } from '@/http/orgs/get-membership'
import { getRecurrence } from '@/http/recurrences/get-recurrence'
import { getTransaction } from '@/http/transactions/get-transaction'
import type { Category } from '@/interfaces/category'
import type { Recurrence } from '@/interfaces/recurrence'
import type { Transaction } from '@/interfaces/transaction'
import EditCategoryDialogPage from './categories/@dialog/(.)[categoryId]/edit/page'
import CreateCategoryDialogPage from './categories/@dialog/(.)create/page'
import DefaultCategoryDialog from './categories/@dialog/default'
import EmptyCategoryDialog from './categories/@dialog/page'
import EditCategoryPage from './categories/[categoryId]/edit/page'
import CreateCategoryPage from './categories/create/page'
import EditRecurrenceDialogPage from './recurrences/@dialog/(.)[recurrenceId]/edit/page'
import CreateRecurrenceDialogPage from './recurrences/@dialog/(.)create/page'
import DefaultRecurrenceDialog from './recurrences/@dialog/default'
import EmptyRecurrenceDialog from './recurrences/@dialog/page'
import EditRecurrencePage from './recurrences/[recurrenceId]/edit/page'
import CreateRecurrencePage from './recurrences/create/page'
import EditTransactionDialogPage from './transactions/@dialog/(.)[transactionId]/edit/page'
import CreateTransactionDialogPage from './transactions/@dialog/(.)create/page'
import DefaultTransactionDialog from './transactions/@dialog/default'
import EmptyTransactionDialog from './transactions/@dialog/page'
import EditTransactionPage from './transactions/[transactionId]/edit/page'
import CreateTransactionPage from './transactions/create/page'

const { redirect, notFound, back, renderForm } = vi.hoisted(() => ({
  redirect: vi.fn((destination: string) => {
    throw new Error(destination)
  }),
  notFound: vi.fn(() => {
    throw new Error('Not found')
  }),
  back: vi.fn(),
  renderForm: vi.fn(),
}))

vi.mock('next/navigation', () => ({
  redirect,
  notFound,
  useRouter: () => ({ back }),
}))
vi.mock('next/headers', () => ({ cookies: vi.fn() }))
vi.mock('@/http/orgs/get-membership', () => ({ getMembership: vi.fn() }))
vi.mock('@/http/users/get-account', () => ({ getAccount: vi.fn() }))
vi.mock('@/http/transactions/get-transaction', () => ({
  getTransaction: vi.fn(),
}))
vi.mock('@/http/recurrences/get-recurrence', () => ({ getRecurrence: vi.fn() }))
vi.mock('@/http/categories/get-category', () => ({ getCategory: vi.fn() }))
vi.mock('@/features/transactions/components/transaction-form', () => ({
  TransactionForm: ({ transaction }: { transaction?: Transaction }) =>
    form('Transaction', transaction),
}))
vi.mock('@/features/recurrences/components/recurrence-form', () => ({
  RecurrenceForm: ({ recurrence }: { recurrence?: Recurrence }) =>
    form('Recurrence', recurrence),
}))
vi.mock('@/features/categories/components/category-form', () => ({
  CategoryForm: ({ category }: { category?: Category }) =>
    form('Category', category),
}))
vi.mock('@/components/intercepted-dialog-content', () => ({
  InterceptedDialog: ({ children }: { children: ReactNode }) =>
    createElement('div', { 'data-intercepted-dialog': '' }, children),
  InterceptedDialogContent: ({ children }: { children: ReactNode }) => children,
}))
vi.mock('@/components/ui/dialog', () => {
  const renderChildren = ({ children }: { children: ReactNode }) => children
  return {
    Dialog: renderChildren,
    DialogHeader: renderChildren,
    DialogTitle: renderChildren,
    DialogDescription: renderChildren,
    DialogFooter: ({ showCloseButton }: { showCloseButton: boolean }) =>
      showCloseButton && createElement('button', { type: 'button' }, 'Close'),
  }
})

function form(resource: string, detail: unknown) {
  renderForm(resource, detail)
  return createElement('form', { 'aria-label': resource })
}

const slug = 'studio'
const userId = '019b76c0-0000-7000-8000-000000000001'
const otherUserId = '019b76c0-0000-7000-8000-000000000002'
const orgId = '019b76c0-0000-7000-8000-000000000003'
const detailId = '019b76c0-0000-7000-8000-000000000004'
const owner = { id: userId, name: 'Morgan', avatarUrl: null }
const date = '2026-01-01T12:00:00.000Z'

const transaction: Transaction = {
  id: detailId,
  title: 'Office rent',
  description: null,
  type: 'expense',
  category: null,
  amount: 100,
  status: 'pending',
  transactionDate: date,
  owner,
  createdAt: date,
}

const recurrence: Recurrence = {
  id: detailId,
  title: 'Monthly rent',
  description: null,
  type: 'expense',
  category: null,
  amount: 100,
  status: 'active',
  frequency: 'monthly',
  interval: 1,
  startDate: date,
  endDate: null,
  nextExecutionDate: date,
  lastGeneratedAt: null,
  isScheduleEnded: false,
  owner,
  createdAt: date,
}

const category: Category = {
  id: detailId,
  name: 'Office',
  slug: 'office',
  color: 'chart-1',
  transactionsCount: 1,
  incomesCount: 0,
  expensesCount: 1,
  isLastUsed: false,
  owner,
  createdAt: date,
}

function mockMembership(role: Role, ownerId = otherUserId) {
  vi.mocked(getMembership).mockResolvedValue({
    membership: { id: 'membership', userId, orgId, role },
    organization: { id: orgId, name: 'Studio', ownerId },
  })
}

function rejectedRequest(status: number, message: string) {
  const client = ky.create({
    fetch: async () => Response.json({ message }, { status }),
    retry: 0,
  })
  return client.get('https://example.test').json<never>()
}

function routeProps(id = detailId) {
  return {
    params: Promise.resolve({
      slug,
      transactionId: id,
      recurrenceId: id,
      categoryId: id,
    }),
  }
}

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(getTransaction).mockResolvedValue({ transaction })
  vi.mocked(getRecurrence).mockResolvedValue({ recurrence })
  vi.mocked(getCategory).mockResolvedValue({ category })
})

const resources = [
  {
    resource: 'Transaction',
    list: 'transactions',
    idParam: 'transactionId',
    detail: transaction,
    getDetail: vi.mocked(getTransaction),
    create: CreateTransactionPage,
    createDialog: CreateTransactionDialogPage,
    edit: EditTransactionPage,
    editDialog: EditTransactionDialogPage,
    emptySlot: EmptyTransactionDialog,
    defaultSlot: DefaultTransactionDialog,
  },
  {
    resource: 'Recurrence',
    list: 'recurrences',
    idParam: 'recurrenceId',
    detail: recurrence,
    getDetail: vi.mocked(getRecurrence),
    create: CreateRecurrencePage,
    createDialog: CreateRecurrenceDialogPage,
    edit: EditRecurrencePage,
    editDialog: EditRecurrenceDialogPage,
    emptySlot: EmptyRecurrenceDialog,
    defaultSlot: DefaultRecurrenceDialog,
  },
  {
    resource: 'Category',
    list: 'categories',
    idParam: 'categoryId',
    detail: category,
    getDetail: vi.mocked(getCategory),
    create: CreateCategoryPage,
    createDialog: CreateCategoryDialogPage,
    edit: EditCategoryPage,
    editDialog: EditCategoryDialogPage,
    emptySlot: EmptyCategoryDialog,
    defaultSlot: DefaultCategoryDialog,
  },
] as const

describe.each(resources)('$resource pages', (entry) => {
  const { resource, list, idParam, detail, getDetail } = entry
  const listPath = `/orgs/${slug}/${list}`

  test('has an empty active list slot as well as a default slot', () => {
    expect(entry.emptySlot()).toBeNull()
    expect(entry.defaultSlot()).toBeNull()
  })

  describe.each([
    {
      surface: 'full page',
      create: entry.create,
      edit: entry.edit,
      intercepted: false,
    },
    {
      surface: 'intercepted dialog',
      create: entry.createDialog,
      edit: entry.editDialog,
      intercepted: true,
    },
  ])('$surface', ({ create, edit, intercepted }) => {
    test.each([
      { profile: 'the owner', ownerId: userId },
      { profile: 'an admin who is not the owner', ownerId: otherUserId },
    ])('allows $profile to create and edit', async ({ ownerId }) => {
      mockMembership('admin', ownerId)

      const createMarkup = renderToStaticMarkup(await create(routeProps()))
      expect(renderForm).toHaveBeenCalledExactlyOnceWith(resource, undefined)
      expect(getDetail).not.toHaveBeenCalled()

      const editMarkup = renderToStaticMarkup(await edit(routeProps()))
      for (const markup of [createMarkup, editMarkup]) {
        expect(markup.includes('data-intercepted-dialog')).toBe(intercepted)
      }
      expect(renderForm).toHaveBeenLastCalledWith(resource, detail)
      expect(renderForm).toHaveBeenCalledTimes(2)
      expect(getDetail).toHaveBeenCalledExactlyOnceWith({
        org: slug,
        [idParam]: detailId,
      })
    })

    test('applies member permissions before rendering either form', async () => {
      mockMembership('member')

      if (resource === 'Transaction') {
        renderToStaticMarkup(await create(routeProps()))
        expect(renderForm).toHaveBeenCalledExactlyOnceWith(resource, undefined)
        expect(getDetail).not.toHaveBeenCalled()

        renderToStaticMarkup(await edit(routeProps()))
        expect(renderForm).toHaveBeenLastCalledWith(resource, detail)
        expect(renderForm).toHaveBeenCalledTimes(2)
        expect(getDetail).toHaveBeenCalledExactlyOnceWith({
          org: slug,
          transactionId: detailId,
        })
        expect(redirect).not.toHaveBeenCalled()
      } else {
        await expect(create(routeProps())).rejects.toThrow(listPath)
        await expect(edit(routeProps())).rejects.toThrow(listPath)

        expect(redirect.mock.calls).toEqual([[listPath], [listPath]])
        expect(getDetail).not.toHaveBeenCalled()
        expect(renderForm).not.toHaveBeenCalled()
      }
    })

    test.each([
      { name: 'billing', destination: `/orgs/${slug}` },
      { name: 'no membership', destination: '/' },
    ])('redirects both entries for $name without loading details', async ({
      name,
      destination,
    }) => {
      if (name === 'billing') {
        mockMembership('billing')
      } else {
        vi.mocked(getMembership).mockImplementation(() =>
          rejectedRequest(403, 'You are not a member of this organization'),
        )
      }

      await expect(create(routeProps())).rejects.toThrow(destination)
      await expect(edit(routeProps())).rejects.toThrow(destination)

      expect(redirect.mock.calls).toEqual([[destination], [destination]])
      expect(getDetail).not.toHaveBeenCalled()
      expect(renderForm).not.toHaveBeenCalled()
    })

    test.each([
      { location: 'missing', id: '019b76c0-0000-7000-8000-000000000005' },
      {
        location: 'in another organization',
        id: '019b76c0-0000-7000-8000-000000000006',
      },
    ])('handles a record that is $location without rendering a form', async ({
      id,
    }) => {
      mockMembership('admin')
      getDetail.mockImplementation(() =>
        rejectedRequest(404, 'Resource not found'),
      )

      if (intercepted) {
        const html = renderToStaticMarkup(await edit(routeProps(id)))
        expect(html).toContain(`${resource} not found`)
        expect(html).toContain('<button type="button">Close</button>')
        expect(html).not.toContain(id)
        expect(notFound).not.toHaveBeenCalled()
      } else {
        await expect(edit(routeProps(id))).rejects.toThrow('Not found')
        expect(notFound).toHaveBeenCalledTimes(1)
      }

      expect(getDetail).toHaveBeenCalledExactlyOnceWith({
        org: slug,
        [idParam]: id,
      })
      expect(renderForm).not.toHaveBeenCalled()
      expect(redirect).not.toHaveBeenCalled()
    })

    test.each([
      401, 403, 500,
    ])('propagates a detail request returning %i', async (status) => {
      mockMembership('admin')
      getDetail.mockImplementation(() =>
        rejectedRequest(status, 'Detail request failed'),
      )

      await expect(edit(routeProps())).rejects.toMatchObject({
        response: { status },
      })

      expect(notFound).not.toHaveBeenCalled()
      expect(redirect).not.toHaveBeenCalled()
      expect(renderForm).not.toHaveBeenCalled()
    })
  })
})

describe.each([
  { name: 'full page', edit: EditTransactionPage },
  { name: 'intercepted dialog', edit: EditTransactionDialogPage },
])('Transaction ownership in the $name', ({ edit }) => {
  test.each([
    { author: 'another member', owner: { ...owner, id: otherUserId } },
    { author: 'unavailable', owner: null },
  ])('only lets an admin edit when the author is $author', async ({
    owner,
  }) => {
    const detail = { ...transaction, owner }
    vi.mocked(getTransaction).mockResolvedValue({ transaction: detail })

    mockMembership('member')
    await expect(edit(routeProps())).rejects.toThrow(
      '/orgs/studio/transactions',
    )
    expect(renderForm).not.toHaveBeenCalled()

    mockMembership('admin')
    renderToStaticMarkup(await edit(routeProps()))
    expect(renderForm).toHaveBeenCalledExactlyOnceWith('Transaction', detail)
  })
})
