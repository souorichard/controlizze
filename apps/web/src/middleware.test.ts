import { NextRequest } from 'next/server'
import { expect, test, vi } from 'vitest'
import { middleware } from './middleware'

vi.mock('./utils/get-url', () => ({
  getUrl: (pathname: string) => `https://example.test${pathname}`,
}))

test.each([
  '/auth/verify-email?code=fixture',
  '/auth/verify-email?required=1',
])('allows a signed-in user to open %s', (url) => {
  const request = new NextRequest(`https://example.test${url}`, {
    headers: { cookie: 'auth-token=test-session' },
  })

  expect(middleware(request).headers.get('location')).toBeNull()
})

test('still redirects a signed-in user away from sign-in', () => {
  const request = new NextRequest('https://example.test/auth/sign-in', {
    headers: { cookie: 'auth-token=test-session' },
  })

  expect(middleware(request).headers.get('location')).toBe(
    'https://example.test/',
  )
})

test('still requires a session on the organization page', () => {
  const request = new NextRequest('https://example.test/orgs/acme/overview')

  expect(middleware(request).headers.get('location')).toBe(
    'https://example.test/auth/sign-in',
  )
})
