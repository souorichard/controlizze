import { DrizzleQueryError } from 'drizzle-orm'
import { ConflictError } from '../../http/errors/conflict-error.ts'

export function rethrowCategoryWriteError(error: unknown): never {
  const cause = error instanceof DrizzleQueryError ? error.cause : error

  if (
    typeof cause === 'object' &&
    cause !== null &&
    'code' in cause &&
    cause.code === '23505' &&
    'constraint' in cause &&
    cause.constraint === 'categories_org_id_name_unique'
  ) {
    throw new ConflictError('A category with this name already exists')
  }

  throw error
}
