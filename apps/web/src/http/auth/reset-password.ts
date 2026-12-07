import { api } from '../api-client'

interface ResetPasswordRequest {
  code: string
  password: string
}

export async function resetPassword({
  code,
  password,
}: ResetPasswordRequest): Promise<void> {
  await api.post('/sessions/forgot-password/reset', {
    searchParams: {
      code,
    },
    json: {
      password,
    },
  })
}
