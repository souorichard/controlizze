import type { Role } from '@controlizze/rbac'
import { ForbiddenError } from '../../http/errors/forbidden-error.ts'
import { getUserPermissions } from '../../utils/get-user-permissions.ts'

export function requireCategoryWriteAccess(
  userId: string,
  role: Role,
  action: 'create' | 'update' | 'delete',
) {
  if (getUserPermissions(userId, role).cannot(action, 'Category')) {
    throw new ForbiddenError(
      `You do not have permission to ${action} categories in this organization`,
    )
  }
}
