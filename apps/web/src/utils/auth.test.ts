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

test('keeps other 403 errors available to the caller', async () => {
  vi.mocked(getMembership).mockImplementation(() =>
    rejectedRequest(403, 'You are not a member of this organization').json(),
  )

  await expect(getOrganizationAccess('acme')).rejects.toMatchObject({
    response: { status: 403 },
  })
  expect(redirect).not.toHaveBeenCalled()
})

test('redirects Billing from financial pages within the organization in the URL', async () => {
  const orgId = '27487f9f-d2a0-7de9-bec0-bac658b50bf0'
  const userId = '86461156-ec48-79e3-87ad-4a883f4a1548'
  const ownerId = 'a774fef0-7c5c-7f98-83a2-27c89dffcea2'
  vi.mocked(getMembership).mockResolvedValue({
    membership: { id: 'membership', userId, orgId, role: 'billing' },
    organization: { id: orgId, ownerId, name: 'Acme' },
  })

  await expect(requireFinancialAccess('acme')).rejects.toThrow('Redirect')
  expect(getMembership).toHaveBeenCalledExactlyOnceWith('acme')
  expect(redirect).toHaveBeenCalledExactlyOnceWith('/orgs/acme')
})
