import { defineAbilityFor } from '@controlizze/rbac'
import { HTTPError } from 'ky'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { getMembership } from '@/http/orgs/get-membership'
import { getAccount } from '@/http/users/get-account'
import { actionError } from './action-error'
import {
  emailVerificationRequiredUrl,
  isEmailVerificationRequired,
} from './email-verification'

async function handleAuthError(error: unknown): Promise<never> {
  if (error instanceof HTTPError) {
    if (error.response.status === 401) {
      redirect('/api/auth/sign-out')
    }

    if (isEmailVerificationRequired(await actionError(error))) {
      redirect(emailVerificationRequiredUrl)
    }
  }

  throw error
}

export async function getCurrentOrg() {
  const cookieStore = await cookies()

  return cookieStore.get('org')?.value ?? null
}

async function getCurrentMembership() {
  const org = await getCurrentOrg()

  if (!org) {
    return null
  }

  try {
    const { membership } = await getMembership(org)
    return membership
  } catch (error) {
    return await handleAuthError(error)
  }
}

export async function ability() {
  const membership = await getCurrentMembership()

  if (!membership) {
    return null
  }

  const ability = defineAbilityFor({
    id: membership.userId,
    role: membership.role,
  })

  return ability
}

export async function auth() {
  const cookieStore = await cookies()
  const token = cookieStore.get('auth-token')?.value

  if (!token) {
    redirect('/auth/sign-in')
  }

  try {
    const { user } = await getAccount()

    return { user }
  } catch (error) {
    return await handleAuthError(error)
  }
}
