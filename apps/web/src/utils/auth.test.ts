import type { Role } from '@controlizze/rbac'
import ky from 'ky'
import { redirect } from 'next/navigation'
import { beforeEach, expect, test, vi } from 'vitest'
import { getMembership } from '@/http/orgs/get-membership'
import { getAccount } from '@/http/users/get-account'
import { auth, getOrganizationAccess, requireFinancialAccess } from './auth'

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get(name: string) {
      if (name === 'auth-token') return { value: 'test-session' }
      if (name === 'org') return { value: 'previous-org' }
    },
  }),
}))
vi.mock('next/navigation', () => ({
  redirect: vi.fn(() => {
    throw new Error('Redirect')
  }),
}))
vi.mock('@/http/orgs/get-membership', () => ({ getMembership: vi.fn() }))
vi.mock('@/http/users/get-account', () => ({ getAccount: vi.fn() }))

function rejectedRequest(status: number, message: string) {
  const client = ky.create({
    fetch: async () => Response.json({ message }, { status }),
    retry: 0,
  })
  return client.get('https://example.test')
}

beforeEach(() => {
  vi.clearAllMocks()
})

const orgId = '27487f9f-d2a0-7de9-bec0-bac658b50bf0'
const userId = '86461156-ec48-79e3-87ad-4a883f4a1548'
const otherOwnerId = 'a774fef0-7c5c-7f98-83a2-27c89dffcea2'

function mockMembership(role: Role, ownerId = otherOwnerId) {
  const result = {
    membership: { id: 'membership', userId, orgId, role },
    organization: { id: orgId, ownerId, name: 'Acme' },
  }
  vi.mocked(getMembership).mockResolvedValue(result)
  return result
}

test('directs an unverified session to verification after reading the account', async () => {
  vi.mocked(getAccount).mockImplementation(() =>
    rejectedRequest(403, 'Email verification required').json(),
  )

  await expect(auth()).rejects.toThrow('Redirect')
  expect(redirect).toHaveBeenCalledExactlyOnceWith(
    '/auth/verify-email?required=1',
  )
})

test('directs an unverified session to verification after reading membership', async () => {
  vi.mocked(getMembership).mockImplementation(() =>
    rejectedRequest(403, 'Email verification required').json(),
  )

  await expect(getOrganizationAccess('acme')).rejects.toThrow('Redirect')
  expect(getMembership).toHaveBeenCalledExactlyOnceWith('acme')
  expect(redirect).toHaveBeenCalledExactlyOnceWith(
    '/auth/verify-email?required=1',
  )
})

test('signs out a session rejected with 401', async () => {
  vi.mocked(getAccount).mockImplementation(() =>
    rejectedRequest(401, 'Invalid or expired token').json(),
  )

  await expect(auth()).rejects.toThrow('Redirect')
  expect(redirect).toHaveBeenCalledExactlyOnceWith('/api/auth/sign-out')
})

test('returns to the global selector when the organization membership is absent', async () => {
  vi.mocked(getMembership).mockImplementation(() =>
    rejectedRequest(403, 'You are not a member of this organization').json(),
  )

  await expect(requireFinancialAccess('acme', 'Transaction')).rejects.toThrow(
    'Redirect',
  )
  expect(getMembership).toHaveBeenCalledExactlyOnceWith('acme')
  expect(redirect).toHaveBeenCalledExactlyOnceWith('/')
})

test.each([
  { status: 403, message: 'Access denied' },
  { status: 500, message: 'You are not a member of this organization' },
])('keeps a $status response with message "$message" available to the caller', async ({
  status,
  message,
}) => {
  vi.mocked(getMembership).mockImplementation(() =>
    rejectedRequest(status, message).json(),
  )

  await expect(getOrganizationAccess('acme')).rejects.toMatchObject({
    response: { status },
  })
  expect(redirect).not.toHaveBeenCalled()
})

test('signs out a session rejected with 401 when reading membership', async () => {
  vi.mocked(getMembership).mockImplementation(() =>
    rejectedRequest(401, 'Invalid or expired token').json(),
  )

  await expect(getOrganizationAccess('acme')).rejects.toThrow('Redirect')
  expect(redirect).toHaveBeenCalledExactlyOnceWith('/api/auth/sign-out')
})

test('propagates an unexpected membership error', async () => {
  const error = new Error('Service unavailable')
  vi.mocked(getMembership).mockRejectedValue(error)

  await expect(getOrganizationAccess('acme')).rejects.toBe(error)
  expect(redirect).not.toHaveBeenCalled()
})

const readChecks = [
  {
    resource: 'Transaction',
    check: () => requireFinancialAccess('acme', 'Transaction'),
  },
  {
    resource: 'Recurrence',
    check: () => requireFinancialAccess('acme', 'Recurrence'),
  },
  {
    resource: 'Category',
    check: () => requireFinancialAccess('acme', 'Category'),
  },
]

test.each(
  readChecks,
)('allows Member to read $resource and returns the resolved access', async ({
  check,
}) => {
  const expected = mockMembership('member')
  const access = await check()

  expect(access).toMatchObject(expected)
  expect(access.subject).toMatchObject({ id: orgId, ownerId: otherOwnerId })
  expect(getMembership).toHaveBeenCalledExactlyOnceWith('acme')
  expect(redirect).not.toHaveBeenCalled()
})

test.each(
  readChecks,
)('redirects Billing away from $resource to the current organization', async ({
  check,
}) => {
  mockMembership('billing')

  await expect(check()).rejects.toThrow('Redirect')
  expect(redirect).toHaveBeenCalledExactlyOnceWith('/orgs/acme')
})

test.each([
  { name: 'the owner', ownerId: userId },
  { name: 'a non-owner admin', ownerId: otherOwnerId },
])('allows $name to create financial resources and update Category', async ({
  ownerId,
}) => {
  const expected = mockMembership('admin', ownerId)
  const results = await Promise.all([
    requireFinancialAccess('acme', 'Transaction', 'create'),
    requireFinancialAccess('acme', 'Recurrence', 'create'),
    requireFinancialAccess('acme', 'Category', 'create'),
    requireFinancialAccess('acme', 'Category', 'update'),
  ])

  for (const access of results) expect(access).toMatchObject(expected)
  expect(redirect).not.toHaveBeenCalled()
})

test('allows Member to create transactions and redirects recurrence creation to the list', async () => {
  const expected = mockMembership('member')

  await expect(
    requireFinancialAccess('acme', 'Transaction', 'create'),
  ).resolves.toMatchObject(expected)
  expect(redirect).not.toHaveBeenCalled()

  await expect(
    requireFinancialAccess('acme', 'Recurrence', 'create'),
  ).rejects.toThrow('Redirect')
  expect(redirect).toHaveBeenCalledExactlyOnceWith('/orgs/acme/recurrences')
})

test.each([
  'create',
  'update',
] as const)('redirects Member from Category %s to its list', async (action) => {
  mockMembership('member')

  await expect(
    requireFinancialAccess('acme', 'Category', action),
  ).rejects.toThrow('Redirect')
  expect(redirect).toHaveBeenCalledExactlyOnceWith('/orgs/acme/categories')
})

test('checks reading before the requested write action', async () => {
  mockMembership('billing')

  await expect(
    requireFinancialAccess('acme', 'Category', 'update'),
  ).rejects.toThrow('Redirect')
  expect(redirect).toHaveBeenCalledExactlyOnceWith('/orgs/acme')
})
