import ky from 'ky'
import { redirect } from 'next/navigation'
import { beforeEach, expect, test, vi } from 'vitest'
import { getMembership } from '@/http/orgs/get-membership'
import { getAccount } from '@/http/users/get-account'
import { ability, auth } from './auth'

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get(name: string) {
      if (name === 'auth-token') return { value: 'test-session' }
      if (name === 'org') return { value: 'acme' }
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

  await expect(ability()).rejects.toThrow('Redirect')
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

  await expect(ability()).rejects.toMatchObject({ response: { status: 403 } })
  expect(redirect).not.toHaveBeenCalled()
})
