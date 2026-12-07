import { api } from '../api-client'

interface VerifyEmailRequest {
  code: string
}

export async function verifyEmail({ code }: VerifyEmailRequest): Promise<void> {
  await api.post('/sessions/verify-email', {
    searchParams: {
      code,
    },
  })
}
