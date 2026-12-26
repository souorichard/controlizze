import { DrizzleQueryError } from 'drizzle-orm'
import { expect, it } from 'vitest'
import { ConflictError } from '../../http/errors/conflict-error.ts'
import { rethrowCategoryWriteError } from '../../services/categories/rethrow-category-write-error.ts'

const constraint = 'categories_org_id_name_unique'
const violation = Object.assign(new Error('Duplicate key'), {
  code: '23505',
  constraint,
})

it.each([
  violation,
  new DrizzleQueryError('insert', [], violation),
])('recognizes the category name violation', async (error) => {
  const result = Promise.reject(error).catch(rethrowCategoryWriteError)

  await expect(result).rejects.toBeInstanceOf(ConflictError)
  await expect(result).rejects.toMatchObject({
    message: 'A category with this name already exists',
  })
})

it.each([
  Object.assign(new Error('Duplicate primary key'), {
    code: '23505',
    constraint: 'categories_pkey',
  }),
  Object.assign(new Error('Different SQLSTATE'), {
    code: '23503',
    constraint,
  }),
  Object.assign(new Error('Missing constraint'), { code: '23505' }),
  new Error('Unexpected failure'),
])('propagates %s unchanged', async (cause) => {
  const error = new DrizzleQueryError('update', [], cause)

  await expect(
    Promise.reject(error).catch(rethrowCategoryWriteError),
  ).rejects.toBe(error)
})
