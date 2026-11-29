import { createHash } from 'node:crypto'
import { expect, test } from 'vitest'
import { authCookieOptions, sessionCookieOptions } from './auth-cookies.ts'
import {
  createPkce,
  type OAuthAttemptProof,
  type OAuthExchange,
  oauthAttemptMaxAge,
  oauthCookieName,
  oauthRedirectUrl,
  resolveOAuthCallback,
} from './oauth-flow.ts'

const state = 'A'.repeat(43)
const verifier = 'B'.repeat(43)
const otherState = 'C'.repeat(43)

test('generates independent PKCE verifiers with a base64url SHA-256 challenge', () => {
  const first = createPkce()
  const second = createPkce()

  expect(first.codeVerifier).toMatch(/^[A-Za-z0-9_-]{43}$/)
  expect(first.codeChallenge).toMatch(/^[A-Za-z0-9_-]{43}$/)
  expect(first.codeVerifier).not.toBe(second.codeVerifier)
  expect(first.codeChallenge).toBe(
    createHash('sha256')
      .update(first.codeVerifier, 'ascii')
      .digest('base64url'),
  )
})

test('uses HttpOnly host-only cookies with appropriate HTTPS and lifetime settings', () => {
  const development = authCookieOptions('http://localhost:3000', 'development')
  const production = authCookieOptions('https://example.test', 'production')
  expect(development).toStrictEqual({
    httpOnly: true,
    secure: false,
    sameSite: 'lax',
    path: '/',
  })
  expect(production).toStrictEqual({ ...development, secure: true })
  expect(() =>
    authCookieOptions('http://localhost:3000', 'production'),
  ).toThrow()
  expect(() =>
    authCookieOptions('http://example.test', 'development'),
  ).toThrow()
  expect(
    sessionCookieOptions('https://example.test', 'production'),
  ).toStrictEqual({
    ...production,
    maxAge: 604800,
  })
  expect(oauthAttemptMaxAge).toBe(600)
  expect(oauthCookieName('GOOGLE', state, production.secure)).toMatch(
    /^__Host-oauth-google-/,
  )
  expect(oauthCookieName('GOOGLE', state, development.secure)).toMatch(
    /^oauth-google-/,
  )
})

type OAuthOperations = Parameters<typeof resolveOAuthCallback>[3]
type ExchangeResult = Awaited<ReturnType<OAuthOperations['exchange']>>

function makeOperations(
  entries: [string, string][] = [],
  result: ExchangeResult | Error = { token: 'local-session-token' },
) {
  const cookies = new Map(entries)
  const reads: string[] = []
  const cancellations: OAuthAttemptProof[] = []
  const exchanges: OAuthExchange[] = []
  const operations: OAuthOperations = {
    readVerifier(name) {
      reads.push(name)
      return cookies.get(name)
    },
    async cancel(proof) {
      cancellations.push(proof)
    },
    async exchange(proof) {
      exchanges.push(proof)
      if (result instanceof Error) throw result
      return result
    },
  }
  return { ...operations, reads, cancellations, exchanges }
}

test('valid callbacks exchange only the proof for their provider and attempt', async () => {
  const google = oauthCookieName('GOOGLE', state, true)
  const github = oauthCookieName('GITHUB', state, true)
  const other = oauthCookieName('GOOGLE', otherState, true)
  const operations = makeOperations([
    [google, verifier],
    [github, 'D'.repeat(43)],
    [other, 'E'.repeat(43)],
  ])

  const success = await resolveOAuthCallback(
    new URLSearchParams({
      state,
      code: 'google-code',
      iss: 'https://accounts.google.com',
    }),
    'GOOGLE',
    true,
    operations,
  )
  expect(success).toStrictEqual({
    cookieName: google,
    token: 'local-session-token',
  })
  expect(operations.exchanges).toStrictEqual([
    { state, code: 'google-code', codeVerifier: verifier },
  ])
  expect(operations.reads).toStrictEqual([google])
  expect(operations.cancellations).toStrictEqual([])

  const parallel = await resolveOAuthCallback(
    new URLSearchParams({ state: otherState, code: 'other-code' }),
    'GOOGLE',
    true,
    operations,
  )
  expect(parallel.cookieName).toBe(other)
  expect(operations.exchanges[1].codeVerifier).toBe('E'.repeat(43))
})

test('missing, duplicated or malformed states and mismatched cookies do not reach the API', async () => {
  const google = oauthCookieName('GOOGLE', state, false)
  const operations = makeOperations([[google, verifier]])

  for (const params of [
    new URLSearchParams({ code: 'code' }),
    new URLSearchParams([
      ['state', state],
      ['state', state],
      ['code', 'code'],
    ]),
    new URLSearchParams({ state: 'invalid', code: 'code' }),
    new URLSearchParams({ state: otherState, code: 'code' }),
  ]) {
    expect(
      await resolveOAuthCallback(params, 'GOOGLE', false, operations),
    ).toStrictEqual({
      notice: 'sign-in-expired',
    })
  }
  expect(
    await resolveOAuthCallback(
      new URLSearchParams({ state, code: 'code' }),
      'GITHUB',
      false,
      operations,
    ),
  ).toStrictEqual({ notice: 'sign-in-expired' })
  expect(operations.cancellations).toStrictEqual([])
  expect(operations.exchanges).toStrictEqual([])
})

test('cancellation and malformed callbacks close only the matched attempt', async () => {
  const cookieName = oauthCookieName('GOOGLE', state, false)
  const operations = makeOperations([[cookieName, verifier]])
  const cancelled = await resolveOAuthCallback(
    new URLSearchParams({
      state,
      error: 'access_denied',
      error_description: 'private detail',
    }),
    'GOOGLE',
    false,
    operations,
  )
  expect(cancelled).toStrictEqual({ cookieName, notice: 'sign-in-cancelled' })

  for (const params of [
    new URLSearchParams({ state }),
    new URLSearchParams({ state, code: 'code', error: 'access_denied' }),
    new URLSearchParams([
      ['state', state],
      ['code', 'first'],
      ['code', 'second'],
    ]),
    new URLSearchParams({
      state,
      code: 'code',
      iss: 'https://wrong.example.test',
    }),
  ]) {
    expect(
      await resolveOAuthCallback(params, 'GOOGLE', false, operations),
    ).toStrictEqual({
      cookieName,
      notice: 'sign-in-failed',
    })
  }
  expect(operations.cancellations.length).toBe(5)
  expect(operations.exchanges).toStrictEqual([])
})

test('a timeout or conflict leaves the session untouched and returns a local notice', async () => {
  const cookieName = oauthCookieName('GITHUB', state, true)
  const params = new URLSearchParams({ state, code: 'code' })
  const timeout = makeOperations(
    [[cookieName, verifier]],
    new Error('private details'),
  )
  const conflict = makeOperations([[cookieName, verifier]], {
    notice: 'use-original-sign-in',
  })
  expect(
    await resolveOAuthCallback(params, 'GITHUB', true, timeout),
  ).toStrictEqual({
    cookieName,
    notice: 'sign-in-failed',
  })
  expect(
    await resolveOAuthCallback(params, 'GITHUB', true, conflict),
  ).toStrictEqual({
    cookieName,
    notice: 'use-original-sign-in',
  })
  expect(timeout.exchanges.length).toBe(1)
  expect(conflict.exchanges.length).toBe(1)
})

test('redirects to a fresh URL without callback parameters or a caller-supplied destination', () => {
  const configured = 'https://example.test'
  expect(oauthRedirectUrl(configured).href).toBe('https://example.test/')
  expect(oauthRedirectUrl(configured, 'sign-in-cancelled').href).toBe(
    'https://example.test/auth/sign-in?notice=sign-in-cancelled',
  )
})
