import type { OAuthExchange } from '@/lib/oauth-flow'
import { api } from '../api-client'

export async function authenticateWithGithub(body: OAuthExchange) {
  return api
    .post('/sessions/github', {
      json: body,
      retry: 0,
      redirect: 'error',
    })
    .json<{ token: string }>()
}
