import type { Role } from '@controlizze/rbac'
import { ForbiddenError } from '../../http/errors/forbidden-error.ts'
import { getUserPermissions } from '../../utils/get-user-permissions.ts'

const forbiddenMessages = {
  create: 'You do not have permission to create recurrences',
  update: 'You do not have permission to update this recurrence',
  delete: 'You do not have permission to delete this recurrence',
}

export function requireRecurrenceWriteAccess(
  userId: string,
  role: Role,
  action: keyof typeof forbiddenMessages,
) {
  if (getUserPermissions(userId, role).cannot(action, 'Recurrence')) {
    throw new ForbiddenError(forbiddenMessages[action])
  }
}
