import type { OAuthExchange } from '@/lib/oauth-flow'
import { api } from '../api-client'

export async function authenticateWithGoogle(body: OAuthExchange) {
  return api
    .post('/sessions/google', {
      json: body,
      retry: 0,
      redirect: 'error',
    })
    .json<{ token: string }>()
}
