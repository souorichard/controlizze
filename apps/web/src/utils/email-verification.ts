import type { ActionError } from '@/interfaces/action'

export const emailVerificationPath = '/auth/verify-email'
export const emailVerificationRequiredUrl = `${emailVerificationPath}?required=1`

export function isEmailVerificationRequired({ status, message }: ActionError) {
  return (
    status === 403 &&
    (message === 'Email verification required' ||
      message === 'Email verification is required')
  )
}
