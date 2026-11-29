import ky from 'ky'
import { cookies } from 'next/headers'
import { env } from '@/env'

export const api = ky.create({
  baseUrl: env.API_URL,
  hooks: {
    beforeRequest: [
      async ({ request }) => {
        const token = (await cookies()).get('auth-token')?.value

        if (token) {
          request.headers.set('Authorization', `Bearer ${token}`)
        }
      },
    ],
  },
})
