import { defineAbilityFor, organizationSchema } from '@controlizze/rbac'
import { type ComponentProps, createElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, expect, test, vi } from 'vitest'
import { OrgSelector } from '@/features/orgs/components/org-selector'
import type { GetOrgsResponse } from '@/http/orgs/get-orgs'
import { getOrganizationLinks } from '@/utils/organization-navigation'
import { Header } from './header'
import { Tabs } from './tabs'

const { getAccount, getOrgs, getMembership, usePathname, useQuery } =
  vi.hoisted(() => ({
    getAccount: vi.fn(),
    getOrgs: vi.fn(),
    getMembership: vi.fn(),
    usePathname: vi.fn(),
    useQuery: vi.fn(),
  }))

vi.mock('@/http/users/get-account', () => ({ getAccount }))
vi.mock('@/http/orgs/get-orgs', () => ({ getOrgs }))
vi.mock('@/http/orgs/get-membership', () => ({ getMembership }))
vi.mock('@/features/orgs/actions', () => ({ getOrgsAction: vi.fn() }))
vi.mock('@tanstack/react-query', () => ({ useQuery }))
vi.mock('next/headers', () => ({
  cookies: async () => ({ get: () => ({ value: 'test-session' }) }),
}))
vi.mock('next/navigation', () => ({ usePathname }))
vi.mock('next/image', () => ({ default: () => null }))
vi.mock('next/link', () => ({
  default: ({
    prefetch,
    ...props
  }: ComponentProps<'a'> & { prefetch?: boolean }) =>
    createElement('a', { ...props, 'data-prefetch': prefetch?.toString() }),
}))
vi.mock('./ui/dropdown-menu', () => {
  const passthrough = ({ children }: { children: ReactNode }) => children

  return {
    DropdownMenu: passthrough,
    DropdownMenuContent: passthrough,
    DropdownMenuGroup: passthrough,
    DropdownMenuItem: passthrough,
    DropdownMenuLabel: passthrough,
    DropdownMenuSeparator: () => createElement('hr'),
    DropdownMenuTrigger: passthrough,
  }
})

const user = {
  id: '019b76c0-0000-7000-8000-000000000001',
  name: 'Taylor',
  email: 'taylor@example.test',
  avatarUrl: null,
}

const orgs: GetOrgsResponse['orgs'] = [
  {
    id: '019b76c0-0000-7000-8000-000000000002',
    name: 'Workshop',
    slug: 'workshop',
    role: 'admin',
    isOwner: true,
    avatarUrl: null,
  },
  {
    id: '019b76c0-0000-7000-8000-000000000003',
    name: 'Studio',
    slug: 'studio',
    role: 'billing',
    isOwner: false,
    avatarUrl: null,
  },
]

beforeEach(() => {
  vi.clearAllMocks()
  getAccount.mockResolvedValue({ user })
  getOrgs.mockResolvedValue({ orgs })
  useQuery.mockReturnValue({ data: orgs, isLoading: false })
})

test.each([
  {
    org: orgs[0],
    activePath: '/orgs/workshop/transactions/entry/edit',
    expected: [
      '/orgs/workshop/overview',
      '/orgs/workshop/transactions',
      '/orgs/workshop/recurrences',
      '/orgs/workshop/categories',
    ],
    selectedTab: '/orgs/workshop/transactions',
  },
  {
    org: orgs[1],
    activePath: '/orgs/studio',
    expected: ['/orgs/studio'],
    selectedTab: '/orgs/studio',
  },
])('shows the same authorized links in desktop and mobile for $org.slug', async ({
  org,
  activePath,
  expected,
  selectedTab,
}) => {
  const subject = organizationSchema.parse({
    id: org.id,
    ownerId: org.isOwner ? user.id : '019b76c0-0000-7000-8000-000000000004',
  })
  const links = getOrganizationLinks(
    org.slug,
    subject,
    defineAbilityFor({ id: user.id, role: org.role }, subject),
  )
  usePathname.mockReturnValue(activePath)

  const desktop = renderToStaticMarkup(createElement(Tabs, { links }))
  const header = renderToStaticMarkup(
    await Header({ slug: org.slug, organizationLinks: links }),
  )
  const accountMenu = header.slice(header.indexOf(user.email))

  const hrefs = (markup: string) =>
    Array.from(markup.matchAll(/href="([^"]+)"/g), ([, href]) => href)

  expect(hrefs(desktop)).toEqual(expected)
  expect(desktop).toMatch(
    new RegExp(`data-current="true"[^>]*href="${selectedTab}"`),
  )
  expect(hrefs(accountMenu)).toEqual([...expected, '/api/auth/sign-out'])
  expect(accountMenu).toContain('Log out')
  expect(header).toContain('href="/create-org"')
})

test('uses canonical links without prefetch or membership lookups in both selectors', async () => {
  const header = renderToStaticMarkup(await Header({ slug: 'workshop' }))
  const selector = renderToStaticMarkup(createElement(OrgSelector))

  for (const markup of [header, selector]) {
    expect(markup).toMatch(/href="\/orgs\/workshop"[^>]*data-prefetch="false"/)
    expect(markup).toMatch(/href="\/orgs\/studio"[^>]*data-prefetch="false"/)
    expect(markup).toContain('href="/create-org"')
  }
  expect(selector).toContain('Owner')
  expect(selector).toContain('Billing')
  expect(getOrgs).toHaveBeenCalledOnce()
  expect(getMembership).not.toHaveBeenCalled()
})

test('retains identity and logout on the global account menu without organization links', async () => {
  const header = renderToStaticMarkup(await Header({ isHome: true }))

  expect(header).toContain(user.email)
  expect(header).toContain('href="/api/auth/sign-out"')
  expect(header).not.toContain('href="/orgs/')
  expect(header).not.toContain('href="/account"')
  expect(getOrgs).not.toHaveBeenCalled()
})
