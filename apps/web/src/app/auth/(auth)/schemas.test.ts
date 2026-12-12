import { zodResolver } from '@hookform/resolvers/zod'
import { expect, test } from 'vitest'
import { resetPasswordSchema } from './forgot-password/reset/schemas'
import { forgotPasswordSchema } from './forgot-password/schemas'
import { signInSchema } from './sign-in/schemas'
import { signUpSchema } from './sign-up/schemas'

const credentials = { email: 'example@example.test', password: 'password' }
const registration = {
  ...credentials,
  name: 'Example',
  confirmPassword: credentials.password,
}

test.each([
  ['sign in', signInSchema],
  ['sign up', signUpSchema],
  ['forgot password', forgotPasswordSchema],
] as const)('uses consistent email messages for %s', (_, schema) => {
  for (const [email, message] of [
    [undefined, 'Enter your email address'],
    ['', 'Enter your email address'],
    ['invalid', 'Enter a valid email address'],
    [123, 'Enter a valid email address'],
  ] as const) {
    expect(
      schema.safeParse({ ...registration, email }).error?.issues[0],
    ).toMatchObject({
      path: ['email'],
      message,
    })
  }
  expect(schema.safeParse(registration).success).toBe(true)
})

test('shows the required email message for a blank field through the resolver', async () => {
  const resolve = zodResolver(signInSchema)
  const { errors } = await resolve(
    { ...credentials, email: '' },
    {},
    { fields: {}, shouldUseNativeValidation: false },
  )

  expect(errors.email?.message).toBe('Enter your email address')
})

test.each([
  ['sign in', signInSchema],
  ['sign up', signUpSchema],
  ['reset password', resetPasswordSchema],
] as const)('uses consistent password limits for %s', (_, schema) => {
  for (const [password, message] of [
    [undefined, 'Enter your password'],
    ['', 'Enter your password'],
    ['1234567', 'Password must be at least 8 characters'],
  ] as const) {
    expect(
      schema.safeParse({ ...registration, password }).error?.issues[0],
    ).toMatchObject({
      path: ['password'],
      message,
    })
  }
  expect(schema.safeParse(registration).success).toBe(true)
})

test.each([
  ['sign up', signUpSchema],
  ['reset password', resetPasswordSchema],
] as const)('distinguishes missing confirmation from a mismatch for %s', (_, schema) => {
  for (const [confirmPassword, message] of [
    [undefined, 'Confirm your password'],
    ['', 'Confirm your password'],
    ['different', 'Passwords do not match'],
  ] as const) {
    expect(
      schema.safeParse({ ...registration, confirmPassword }).error?.issues[0],
    ).toMatchObject({
      path: ['confirmPassword'],
      message,
    })
  }
})

test.each([
  ['', 'Enter your name'],
  ['Ex', 'Name must be at least 3 characters'],
])('explains an invalid sign-up name %j', (name, message) => {
  expect(
    signUpSchema.safeParse({ ...registration, name }).error?.issues[0],
  ).toMatchObject({
    path: ['name'],
    message,
  })
})
