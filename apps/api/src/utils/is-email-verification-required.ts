const emailVerificationGracePeriodMs = 60 * 60 * 1000

export function isEmailVerificationRequired(user: {
  createdAt: Date
  emailVerifiedAt: Date | null
}): boolean {
  return (
    !user.emailVerifiedAt &&
    Date.now() - user.createdAt.getTime() >= emailVerificationGracePeriodMs
  )
}
