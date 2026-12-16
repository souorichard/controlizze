import type { schema } from '../../db/schema/index.ts'
import { emails } from '../../lib/mail/index.ts'
import { replaceAccountToken } from './replace-account-token.ts'

interface RequestPasswordRecoverOptions {
  email: (typeof schema.users.$inferSelect)['email']
}

export async function requestPasswordRecover({
  email,
}: RequestPasswordRecoverOptions) {
  const message = await replaceAccountToken({ email, type: 'password_recover' })
  if (message) await emails.sendRecoverPasswordEmail(message)
}
