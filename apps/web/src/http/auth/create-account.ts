import { api } from '../api-client'

interface CreateAccountRequest {
  name: string
  email: string
  password: string
}

export async function createAccount({
  name,
  email,
  password,
}: CreateAccountRequest): Promise<void> {
  await api.post('/accounts', {
    json: {
      name,
      email,
      password,
    },
  })
}
