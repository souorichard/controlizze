import { createHash, randomBytes } from 'node:crypto'

export type OAuthProvider = 'GOOGLE' | 'GITHUB'
export type OAuthAttemptProof = { state: string; codeVerifier: string }
export type OAuthExchange = OAuthAttemptProof & { code: string }
export type OAuthNotice =
  | 'sign-in-cancelled'
  | 'sign-in-expired'
  | 'sign-in-failed'
  | 'use-original-sign-in'

type ExchangeResult = { token: string } | { notice: OAuthNotice }
type CallbackResult =
  | (ExchangeResult & { cookieName: string })
  | { notice: OAuthNotice; cookieName?: never }

const statePattern = /^[A-Za-z0-9_-]{43}$/
const verifierPattern = /^[A-Za-z0-9._~-]{43,128}$/
export const oauthAttemptMaxAge = 10 * 60

export function createPkce() {
  const codeVerifier = randomBytes(32).toString('base64url')
  const codeChallenge = createHash('sha256')
    .update(codeVerifier, 'ascii')
    .digest('base64url')

  return { codeVerifier, codeChallenge }
}

export function oauthCookieName(
  provider: OAuthProvider,
  state: string,
  secure: boolean,
) {
  return `${secure ? '__Host-' : ''}oauth-${provider.toLowerCase()}-${state}`
}

export async function resolveOAuthCallback(
  query: URLSearchParams,
  provider: OAuthProvider,
  secure: boolean,
  operations: {
    readVerifier: (cookieName: string) => string | undefined
    cancel: (proof: OAuthAttemptProof) => Promise<void>
    exchange: (proof: OAuthExchange) => Promise<ExchangeResult>
  },
): Promise<CallbackResult> {
  const [state, ...otherStates] = query.getAll('state')
  if (!state || otherStates.length || !statePattern.test(state)) {
    return { notice: 'sign-in-expired' }
  }

  const cookieName = oauthCookieName(provider, state, secure)
  const codeVerifier = operations.readVerifier(cookieName)
  if (!codeVerifier || !verifierPattern.test(codeVerifier)) {
    return { notice: 'sign-in-expired' }
  }

  const proof = { state, codeVerifier }
  const codes = query.getAll('code')
  const errors = query.getAll('error')
  const issuers = query.getAll('iss')
  const validIssuer =
    !issuers.length ||
    (provider === 'GOOGLE' &&
      issuers.length === 1 &&
      issuers[0] === 'https://accounts.google.com')
  const validCode =
    codes.length === 1 && codes[0].length > 0 && codes[0].length <= 2048

  if (!validIssuer || !validCode || errors.length) {
    await operations.cancel(proof).catch(() => undefined)
    const cancelled =
      validIssuer &&
      codes.length === 0 &&
      errors.length === 1 &&
      errors[0] === 'access_denied'

    return {
      cookieName,
      notice: cancelled ? 'sign-in-cancelled' : 'sign-in-failed',
    }
  }

  try {
    return {
      cookieName,
      ...(await operations.exchange({ ...proof, code: codes[0] })),
    }
  } catch {
    return { cookieName, notice: 'sign-in-failed' }
  }
}

export function oauthRedirectUrl(origin: string, notice?: OAuthNotice) {
  const url = new URL(notice ? '/auth/sign-in' : '/', origin)
  if (notice) url.searchParams.set('notice', notice)
  return url
}
