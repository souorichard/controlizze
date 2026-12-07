import type { OAuthAttemptProof, OAuthProvider } from '@/lib/oauth-flow'
import { api } from '../api-client'

export async function createOAuthAttempt(
  provider: OAuthProvider,
  codeChallenge: string,
) {
  return api
    .post('/sessions/oauth/attempts', {
      json: { provider, codeChallenge },
      retry: 0,
      redirect: 'error',
    })
    .json<{ state: string }>()
}

export async function cancelOAuthAttempt(
  provider: OAuthProvider,
  proof: OAuthAttemptProof,
): Promise<void> {
  await api.post('/sessions/oauth/attempts/cancel', {
    json: { ...proof, provider },
    retry: 0,
    redirect: 'error',
  })
}
