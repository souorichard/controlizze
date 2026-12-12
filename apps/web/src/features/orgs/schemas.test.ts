import { expect, test } from 'vitest'
import { createOrgSchema } from './schemas'

test.each([
  [{}, 'name', 'Enter an organization name'],
  [{ name: '' }, 'name', 'Enter an organization name'],
  [{ name: 1 }, 'name', 'Enter an organization name'],
  [
    { name: 'Workshop', description: false },
    'description',
    'Enter a valid description',
  ],
] as const)('explains the invalid organization field in %j', (values, field, message) => {
  expect(createOrgSchema.safeParse(values).error?.issues[0]).toMatchObject({
    path: [field],
    message,
  })
})

test('keeps the organization description optional', () => {
  const values = { name: 'Workshop' }
  expect(createOrgSchema.parse(values)).toEqual(values)
})
