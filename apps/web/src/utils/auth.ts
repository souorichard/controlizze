import { defineAbilityFor, organizationSchema } from '@controlizze/rbac'
import { HTTPError } from 'ky'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { cache } from 'react'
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

export const getOrganizationAccess = cache(async (slug: string) => {
  try {
    const { membership, organization } = await getMembership(slug)
    const subject = organizationSchema.parse(organization)
    const permissions = defineAbilityFor(
      { id: membership.userId, role: membership.role },
      subject,
    )
    return { organization, subject, membership, permissions }
  } catch (error) {
    return await handleAuthError(error)
  }
})

export async function requireFinancialAccess(slug: string) {
  const { permissions } = await getOrganizationAccess(slug)
  if (permissions.cannot('read', 'Transaction')) redirect(`/orgs/${slug}`)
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
