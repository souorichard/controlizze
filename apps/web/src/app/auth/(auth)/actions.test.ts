import { createHash } from 'node:crypto'
import { redirect } from 'next/navigation'
import { beforeEach, expect, test, vi } from 'vitest'
import { createOAuthAttempt } from '@/http/auth/oauth-attempts'
import { signInWithGithubAction, signInWithGoogleAction } from './actions'

const { setCookie } = vi.hoisted(() => ({
  setCookie: vi.fn<(name: string, value: string, options: object) => void>(),
}))

vi.mock('next/headers', () => ({ cookies: async () => ({ set: setCookie }) }))
vi.mock('next/navigation', () => ({
  redirect: vi.fn(() => {
    throw new Error('Redirect')
  }),
}))
vi.mock('@/env', () => ({
  env: {
    NODE_ENV: 'production',
    NEXT_PUBLIC_WEB_URL: 'https://web.example.test',
    NEXT_PUBLIC_GOOGLE_CLIENT_ID: 'test-google-id',
    NEXT_PUBLIC_GITHUB_CLIENT_ID: 'test-github-id',
  },
}))
vi.mock('@/http/auth/oauth-attempts', () => ({ createOAuthAttempt: vi.fn() }))

const state = 'a'.repeat(43)

beforeEach(() => {
  vi.clearAllMocks()
})

test('returns the fixed Google destination with state and an S256 challenge', async () => {
  vi.mocked(createOAuthAttempt).mockResolvedValueOnce({ state })

  const destination = new URL(await signInWithGoogleAction())
  expect(destination.origin + destination.pathname).toBe(
    'https://accounts.google.com/o/oauth2/v2/auth',
  )
  expect(destination.searchParams.get('redirect_uri')).toBe(
    'https://web.example.test/api/auth/callback/google',
  )
  expect(destination.searchParams.get('state')).toBe(state)
  expect(destination.searchParams.get('code_challenge_method')).toBe('S256')
  expect(destination.searchParams.has('code_verifier')).toBe(false)

  expect(setCookie).toHaveBeenCalledOnce()
  const [name, verifier, options] = setCookie.mock.calls[0]
  expect(name).toBe(`__Host-oauth-google-${state}`)
  expect(options).toEqual({
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 600,
  })
  const challenge = createHash('sha256')
    .update(verifier, 'ascii')
    .digest('base64url')
  expect(destination.searchParams.get('code_challenge')).toBe(challenge)
  expect(createOAuthAttempt).toHaveBeenCalledExactlyOnceWith(
    'google',
    challenge,
  )
})

test('returns the local failure destination when the API returns an invalid state', async () => {
  vi.mocked(createOAuthAttempt).mockResolvedValueOnce({ state: 'invalid' })

  await expect(signInWithGoogleAction()).resolves.toBe(
    'https://web.example.test/auth/sign-in?notice=sign-in-failed',
  )
  expect(setCookie).not.toHaveBeenCalled()
})

test('keeps the GitHub server redirect and email scope', async () => {
  vi.mocked(createOAuthAttempt).mockResolvedValueOnce({ state })

  await expect(signInWithGithubAction()).rejects.toThrow('Redirect')

  expect(redirect).toHaveBeenCalledOnce()
  const [href] = vi.mocked(redirect).mock.calls[0]
  const destination = new URL(href)
  expect(destination.origin + destination.pathname).toBe(
    'https://github.com/login/oauth/authorize',
  )
  expect(destination.searchParams.get('state')).toBe(state)
  expect(destination.searchParams.get('code_challenge_method')).toBe('S256')
  expect(destination.searchParams.get('scope')).toBe('user:email')
})
