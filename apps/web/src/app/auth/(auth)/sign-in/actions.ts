'use server'

import { cookies } from 'next/headers'
import { env } from '@/env'
import { authenticateWithPassword } from '@/http/auth/authenticate-with-password'
import type { ActionResponse } from '@/interfaces/action'
import { sessionCookieOptions } from '@/lib/auth-cookies'
import { actionError } from '@/utils/action-error'
import type { SignInData } from './schemas'

export async function signIn({
  email,
  password,
}: SignInData): Promise<ActionResponse> {
  try {
    const { token } = await authenticateWithPassword({ email, password })

    const cookieStore = await cookies()
    cookieStore.set(
      'auth-token',
      token,
      sessionCookieOptions(env.NEXT_PUBLIC_WEB_URL, env.NODE_ENV),
    )
  } catch (error) {
    return await actionError(error)
  }

  return {
    success: true,
    message: 'Signed in successfully!',
  }
}
