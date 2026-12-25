import type { AppAbility, Organization, Role } from '@controlizze/rbac'

export const financialModulePaths = {
  Transaction: 'transactions',
  Recurrence: 'recurrences',
  Category: 'categories',
} as const

export interface OrganizationLink {
  id:
    | 'organization'
    | 'overview'
    | (typeof financialModulePaths)[keyof typeof financialModulePaths]
  href: string
  label: string
}

export function getOrganizationPath(slug: string) {
  return `/orgs/${slug}`
}

export function getOrganizationLinks(
  slug: string,
  subject: Organization,
  permissions: AppAbility,
): OrganizationLink[] {
  const path = getOrganizationPath(slug)
  const links: OrganizationLink[] = []

  if (permissions.can('read', 'Transaction')) {
    links.push(
      { id: 'overview', href: `${path}/overview`, label: 'Overview' },
      {
        id: 'transactions',
        href: `${path}/${financialModulePaths.Transaction}`,
        label: 'Transactions',
      },
    )
  } else if (permissions.can('read', subject)) {
    links.push({ id: 'organization', href: path, label: 'Organization' })
  }

  if (permissions.can('read', 'Recurrence')) {
    links.push({
      id: 'recurrences',
      href: `${path}/${financialModulePaths.Recurrence}`,
      label: 'Recurrences',
    })
  }

  if (permissions.can('read', 'Category')) {
    links.push({
      id: 'categories',
      href: `${path}/${financialModulePaths.Category}`,
      label: 'Categories',
    })
  }

  return links
}

export function getOrganizationRoleLabel({
  isOwner,
  role,
}: {
  isOwner: boolean
  role: Role
}) {
  if (isOwner) return 'Owner'
  return { admin: 'Admin', member: 'Member', billing: 'Billing' }[role]
}
