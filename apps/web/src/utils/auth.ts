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
import {
  financialModulePaths,
  getOrganizationPath,
} from './organization-navigation'

async function handleAuthError(
  error: unknown,
  scope: 'account' | 'organization',
): Promise<never> {
  if (error instanceof HTTPError) {
    if (error.response.status === 401) {
      redirect('/api/auth/sign-out')
    }

    const result = await actionError(error)
    if (isEmailVerificationRequired(result)) {
      redirect(emailVerificationRequiredUrl)
    }

    if (
      scope === 'organization' &&
      result.status === 403 &&
      result.message === 'You are not a member of this organization'
    ) {
      redirect('/')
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
    return await handleAuthError(error, 'organization')
  }
})

type FinancialAccess =
  | [resource: 'Transaction', action?: 'read' | 'create']
  | [resource: 'Recurrence' | 'Category', action?: 'read' | 'create' | 'update']

export async function requireFinancialAccess(
  slug: string,
  ...[resource, action = 'read']: FinancialAccess
) {
  const access = await getOrganizationAccess(slug)

  if (access.permissions.cannot('read', resource)) {
    redirect(getOrganizationPath(slug))
  }

  if (action !== 'read' && access.permissions.cannot(action, resource)) {
    redirect(`${getOrganizationPath(slug)}/${financialModulePaths[resource]}`)
  }

  return access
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
    return await handleAuthError(error, 'account')
  }
}
