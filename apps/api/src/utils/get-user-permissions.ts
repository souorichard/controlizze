import {
  defineAbilityFor,
  type Organization,
  type Role,
  userSchema,
} from '@controlizze/rbac'

export function getUserPermissions(
  userId: string,
  role: Role,
  organization?: Organization,
) {
  const authUser = userSchema.parse({
    id: userId,
    role,
  })

  const ability = defineAbilityFor(authUser, organization)

  return ability
}
