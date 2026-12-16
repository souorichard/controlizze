import { BadRequestError } from '../../http/errors/bad-request-error.ts'
import { getGoogleOAuthProfile } from '../../lib/oauth/google.ts'
import { consumeOAuthAttempt } from './consume-oauth-attempt.ts'
import type { OAuthExchangeOptions } from './oauth-exchange-options.ts'
import { resolveOAuthAccount } from './resolve-oauth-account.ts'

export async function authenticateWithGoogle({
  code,
  state,
  codeVerifier,
}: OAuthExchangeOptions) {
  const provider = 'google'
  if (!(await consumeOAuthAttempt({ provider, state, codeVerifier }))) {
    throw new BadRequestError('Invalid or expired OAuth attempt')
  }

  const { providerAccountId, name, avatarUrl, email, emailVerified } =
    await getGoogleOAuthProfile({
      code,
      codeVerifier,
      signal: AbortSignal.timeout(10_000),
    })

  return resolveOAuthAccount({
    provider,
    providerAccountId,
    name,
    avatarUrl,
    getVerifiedEmail: () => {
      if (!email || emailVerified !== true) {
        throw new BadRequestError('A verified email is required')
      }
      return email
    },
  })
}
