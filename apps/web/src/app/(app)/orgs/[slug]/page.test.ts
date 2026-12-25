import type { ComponentProps, ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, expect, test, vi } from 'vitest'
import type { Header } from '@/components/header'
import type { Tabs } from '@/components/tabs'
import { requireFinancialAccess } from '@/utils/auth'
import OrganizationLayout from './layout'
import OrganizationPage from './page'

const { getMembership, header, tabs, redirect } = vi.hoisted(() => ({
  getMembership: vi.fn(),
  header: vi.fn((_props: ComponentProps<typeof Header>) => null),
  tabs: vi.fn((_props: ComponentProps<typeof Tabs>) => null),
  redirect: vi.fn((destination: string) => {
    throw new Error(destination)
  }),
}))

vi.mock('@/components/header', () => ({ Header: header }))
vi.mock('@/components/tabs', () => ({ Tabs: tabs }))
vi.mock('@/http/orgs/get-membership', () => ({ getMembership }))
vi.mock('@/http/users/get-account', () => ({ getAccount: vi.fn() }))
vi.mock('next/headers', () => ({ cookies: vi.fn() }))
vi.mock('next/navigation', () => ({ redirect }))

const userId = '019b76c0-0000-7000-8000-000000000001'
const ownerId = '019b76c0-0000-7000-8000-000000000002'
const organizations = {
  workshop: {
    organization: {
      id: '019b76c0-0000-7000-8000-000000000003',
      name: 'Workshop',
      ownerId: userId,
    },
    role: 'admin',
  },
  studio: {
    organization: {
      id: '019b76c0-0000-7000-8000-000000000004',
      name: 'Studio',
      ownerId,
    },
    role: 'billing',
  },
  office: {
    organization: {
      id: '019b76c0-0000-7000-8000-000000000005',
      name: 'Office',
      ownerId,
    },
    role: 'member',
  },
} as const

beforeEach(() => {
  vi.clearAllMocks()
  getMembership.mockImplementation(async (slug: keyof typeof organizations) => {
    const { organization, role } = organizations[slug]
    return {
      organization,
      membership: {
        id: 'test-membership',
        orgId: organization.id,
        userId,
        role,
      },
    }
  })
})

function routeProps(slug: keyof typeof organizations, children?: ReactNode) {
  return { params: Promise.resolve({ slug }), children }
}

test('recomputes the shared links for each selected organization in the same session', async () => {
  for (const [slug, ids] of [
    ['workshop', ['overview', 'transactions', 'recurrences', 'categories']],
    ['studio', ['organization']],
    ['office', ['overview', 'transactions', 'recurrences', 'categories']],
  ] as const) {
    renderToStaticMarkup(await OrganizationLayout(routeProps(slug)))
    const navigation = header.mock.lastCall?.[0]
    expect(navigation?.slug).toBe(slug)
    expect(navigation?.organizationLinks?.map(({ id }) => id)).toEqual(ids)
    expect(tabs.mock.lastCall?.[0].links).toBe(navigation?.organizationLinks)
  }
  expect(getMembership.mock.calls).toEqual([
    ['workshop'],
    ['studio'],
    ['office'],
  ])
})

test('resolves the destination after selecting organizations with different roles', async () => {
  await expect(OrganizationPage(routeProps('workshop'))).rejects.toThrow(
    '/orgs/workshop/overview',
  )
  await expect(OrganizationPage(routeProps('office'))).rejects.toThrow(
    '/orgs/office/overview',
  )
  const billing = renderToStaticMarkup(
    await OrganizationPage(routeProps('studio')),
  )

  expect(billing).toContain('Studio')
  expect(billing).toContain('Billing access')
  expect(redirect.mock.calls).toEqual([
    ['/orgs/workshop/overview'],
    ['/orgs/office/overview'],
  ])
})

test('lets Billing reach organization details after denying Overview without a redirect loop', async () => {
  await expect(requireFinancialAccess('studio', 'Transaction')).rejects.toThrow(
    '/orgs/studio',
  )
  const result = await OrganizationPage(routeProps('studio'))

  expect(renderToStaticMarkup(result)).toContain('Billing access')
  expect(redirect).toHaveBeenCalledExactlyOnceWith('/orgs/studio')
})
