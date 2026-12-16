import type { schema } from '../../db/schema/index.ts'
import { emails } from '../../lib/mail/index.ts'
import { replaceAccountToken } from './replace-account-token.ts'

interface ResendVerificationOptions {
  email: (typeof schema.users.$inferSelect)['email']
}

export async function resendVerification({ email }: ResendVerificationOptions) {
  const message = await replaceAccountToken({
    email,
    type: 'email_verification',
  })
  if (message) await emails.sendVerifyEmailEmail(message)
}
