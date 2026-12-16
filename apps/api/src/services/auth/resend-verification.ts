import { randomBytes } from 'node:crypto'
import dayjs from 'dayjs'
import { and, eq } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { emails } from '../../lib/mail/index.ts'
import { hashToken } from '../../utils/hash-token.ts'

interface ResendVerificationOptions {
  email: (typeof schema.users.$inferSelect)['email']
}

export async function resendVerification({ email }: ResendVerificationOptions) {
  const [user] = await db
    .select({
      id: schema.users.id,
      name: schema.users.name,
      emailVerifiedAt: schema.users.emailVerifiedAt,
    })
    .from(schema.users)
    .where(eq(schema.users.email, email))
    .limit(1)

  if (!user || user.emailVerifiedAt) {
    return
  }

  await db
    .delete(schema.tokens)
    .where(
      and(
        eq(schema.tokens.userId, user.id),
        eq(schema.tokens.type, 'email_verification'),
      ),
    )

  const code = randomBytes(32).toString('hex')
  const codeHash = hashToken(code)

  await db.insert(schema.tokens).values({
    tokenHash: codeHash,
    type: 'email_verification',
    userId: user.id,
    expiresAt: dayjs().add(1, 'hour').toDate(),
  })

  await emails.sendVerifyEmailEmail({
    to: email,
    code,
    userName: user.name,
  })
}
