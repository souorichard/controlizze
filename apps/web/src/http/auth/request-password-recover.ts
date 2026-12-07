import { api } from '../api-client'

interface RequestPasswordRecoverRequest {
  email: string
}

export async function requestPasswordRecover({
  email,
}: RequestPasswordRecoverRequest): Promise<void> {
  await api.post('/sessions/forgot-password', {
    json: {
      email,
    },
  })
}
