import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'
import { authCookieOptions, sessionCookieOptions } from './auth-cookies.ts'
import {
  createPkce,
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

  assert.match(first.codeVerifier, /^[A-Za-z0-9_-]{43}$/)
  assert.match(first.codeChallenge, /^[A-Za-z0-9_-]{43}$/)
  assert.notEqual(first.codeVerifier, second.codeVerifier)
  assert.equal(
    first.codeChallenge,
    createHash('sha256')
      .update(first.codeVerifier, 'ascii')
      .digest('base64url'),
  )
})

test('uses HttpOnly host-only cookies with appropriate HTTPS and lifetime settings', () => {
  const development = authCookieOptions('http://localhost:3000', 'development')
  const production = authCookieOptions('https://example.test', 'production')
  assert.deepEqual(development, {
    httpOnly: true,
    secure: false,
    sameSite: 'lax',
    path: '/',
  })
  assert.deepEqual(production, { ...development, secure: true })
  assert.throws(() => authCookieOptions('http://localhost:3000', 'production'))
  assert.throws(() => authCookieOptions('http://example.test', 'development'))
  assert.deepEqual(sessionCookieOptions('https://example.test', 'production'), {
    ...production,
    maxAge: 604800,
  })
  assert.equal(oauthAttemptMaxAge, 600)
  assert.match(
    oauthCookieName('GOOGLE', state, production.secure),
    /^__Host-oauth-google-/,
  )
  assert.match(
    oauthCookieName('GOOGLE', state, development.secure),
    /^oauth-google-/,
  )
})

function makeOperations(
  entries = [],
  result = { token: 'local-session-token' },
) {
  const cookies = new Map(entries)
  const reads = []
  const cancellations = []
  const exchanges = []
  return {
    reads,
    cancellations,
    exchanges,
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
  assert.deepEqual(success, {
    cookieName: google,
    token: 'local-session-token',
  })
  assert.deepEqual(operations.exchanges, [
    { state, code: 'google-code', codeVerifier: verifier },
  ])
  assert.deepEqual(operations.reads, [google])
  assert.deepEqual(operations.cancellations, [])

  const parallel = await resolveOAuthCallback(
    new URLSearchParams({ state: otherState, code: 'other-code' }),
    'GOOGLE',
    true,
    operations,
  )
  assert.equal(parallel.cookieName, other)
  assert.equal(operations.exchanges[1].codeVerifier, 'E'.repeat(43))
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
    assert.deepEqual(
      await resolveOAuthCallback(params, 'GOOGLE', false, operations),
      {
        notice: 'sign-in-expired',
      },
    )
  }
  assert.deepEqual(
    await resolveOAuthCallback(
      new URLSearchParams({ state, code: 'code' }),
      'GITHUB',
      false,
      operations,
    ),
    { notice: 'sign-in-expired' },
  )
  assert.deepEqual(operations.cancellations, [])
  assert.deepEqual(operations.exchanges, [])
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
  assert.deepEqual(cancelled, { cookieName, notice: 'sign-in-cancelled' })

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
    assert.deepEqual(
      await resolveOAuthCallback(params, 'GOOGLE', false, operations),
      {
        cookieName,
        notice: 'sign-in-failed',
      },
    )
  }
  assert.equal(operations.cancellations.length, 5)
  assert.deepEqual(operations.exchanges, [])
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
  assert.deepEqual(
    await resolveOAuthCallback(params, 'GITHUB', true, timeout),
    {
      cookieName,
      notice: 'sign-in-failed',
    },
  )
  assert.deepEqual(
    await resolveOAuthCallback(params, 'GITHUB', true, conflict),
    {
      cookieName,
      notice: 'use-original-sign-in',
    },
  )
  assert.equal(timeout.exchanges.length, 1)
  assert.equal(conflict.exchanges.length, 1)
})

test('redirects to a fresh URL without callback parameters or a caller-supplied destination', () => {
  const configured = 'https://example.test'
  assert.equal(oauthRedirectUrl(configured).href, 'https://example.test/')
  assert.equal(
    oauthRedirectUrl(configured, 'sign-in-cancelled').href,
    'https://example.test/auth/sign-in?notice=sign-in-cancelled',
  )
})
