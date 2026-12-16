import type { Role } from '@controlizze/rbac'

export function getOrganizationHome({
  slug,
  role,
}: {
  slug: string
  role: Role
}) {
  const path = `/orgs/${slug}`
  return role === 'billing' ? path : `${path}/overview`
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
