import ky from 'ky'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { beforeEach, expect, test, vi } from 'vitest'
import { authenticateWithPassword } from '@/http/auth/authenticate-with-password'
import { signIn } from './actions'

vi.mock('next/headers', () => ({ cookies: vi.fn() }))
vi.mock('next/navigation', () => ({
  redirect: vi.fn(() => {
    throw new Error('Redirect')
  }),
}))
vi.mock('@/env', () => ({ env: {} }))
vi.mock('@/http/auth/authenticate-with-password', () => ({
  authenticateWithPassword: vi.fn(),
}))

const credentials = { email: 'john@example.test', password: 'test-password' }

function rejectSignIn(status: number, message: string) {
  const client = ky.create({
    fetch: async () => Response.json({ message }, { status }),
    retry: 0,
  })
  vi.mocked(authenticateWithPassword).mockImplementation(() =>
    client.post('https://example.test').json(),
  )
}

beforeEach(() => {
  vi.clearAllMocks()
})

test('offers verification when the password is valid but email verification is required', async () => {
  rejectSignIn(403, 'Email verification is required')

  await expect(signIn(credentials)).rejects.toThrow('Redirect')
  expect(redirect).toHaveBeenCalledExactlyOnceWith(
    '/auth/verify-email?required=1',
  )
  expect(cookies).not.toHaveBeenCalled()
})

test('preserves the generic response for invalid credentials', async () => {
  rejectSignIn(400, 'Invalid credentials')

  await expect(signIn(credentials)).resolves.toStrictEqual({
    success: false,
    status: 400,
    message: 'Invalid credentials',
  })
  expect(redirect).not.toHaveBeenCalled()
  expect(cookies).not.toHaveBeenCalled()
})
