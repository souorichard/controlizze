import { BadRequestError } from '../../http/errors/bad-request-error.ts'
import { getGithubOAuthProfile } from '../../lib/oauth/github.ts'
import { consumeOAuthAttempt } from './consume-oauth-attempt.ts'
import type { OAuthExchangeOptions } from './oauth-exchange-options.ts'
import { resolveOAuthAccount } from './resolve-oauth-account.ts'

export async function authenticateWithGithub({
  code,
  state,
  codeVerifier,
}: OAuthExchangeOptions) {
  const provider = 'github'
  if (!(await consumeOAuthAttempt({ provider, state, codeVerifier }))) {
    throw new BadRequestError('Invalid or expired OAuth attempt')
  }

  const { providerAccountId, name, avatarUrl, scope, getPrimaryVerifiedEmail } =
    await getGithubOAuthProfile({
      code,
      codeVerifier,
      signal: AbortSignal.timeout(10_000),
    })

  return resolveOAuthAccount({
    provider,
    providerAccountId,
    name,
    avatarUrl,
    getVerifiedEmail: async () => {
      const scopes = scope.split(',').map((entry) => entry.trim())
      if (!scopes.includes('user:email') && !scopes.includes('user')) {
        throw new BadRequestError('GitHub email access is required')
      }

      const email = await getPrimaryVerifiedEmail()
      if (!email) {
        throw new BadRequestError('A verified email is required')
      }

      return email
    },
  })
}
