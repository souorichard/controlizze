import type { AbilityBuilder } from '@casl/ability'
import type { AppAbility } from './index.ts'
import type { Organization } from './models/organization.ts'
import type { User } from './models/user.ts'
import type { Role } from './roles.ts'

type PermissionsRole = (
  user: User,
  builder: AbilityBuilder<AppAbility>,
  organization?: Organization,
) => void

export const permissions: Record<Role, PermissionsRole> = {
  admin(user, { can }, organization) {
    can('read', 'User')
    can('read', 'Member')
    can('manage', ['Transaction', 'Recurrence', 'Category'])

    if (!organization) return

    can(['update', 'delete', 'transfer_ownership'], 'Organization', {
      id: organization.id,
      ownerId: user.id,
    })

    const isOwner = organization.ownerId === user.id
    const allowedRoles: Role[] = isOwner
      ? ['admin', 'member', 'billing']
      : ['member', 'billing']
    can(['update', 'delete'], 'Member', {
      orgId: organization.id,
      userId: { $nin: [user.id, organization.ownerId] },
      role: { $in: allowedRoles },
    })
    can(['create', 'read', 'revoke'], 'Invite', {
      orgId: organization.id,
      role: { $in: allowedRoles },
    })
  },
  member(user, { can }) {
    can('read', 'User')
    can('read', 'Member')
    can(['create', 'read'], ['Transaction', 'Recurrence'])
    can(['update', 'delete'], ['Transaction', 'Recurrence'], {
      ownerId: { $eq: user.id },
    })
    can('read', 'Category')
  },
  billing() {},
}
