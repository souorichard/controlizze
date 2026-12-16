import { randomBytes } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { emails } from '../../lib/mail/index.ts'
import { hashToken } from '../../utils/hash-token.ts'

interface RequestPasswordRecoverOptions {
  email: (typeof schema.users.$inferSelect)['email']
}

export async function requestPasswordRecover({
  email,
}: RequestPasswordRecoverOptions) {
  const [userFromEmail] = await db
    .select({
      id: schema.users.id,
      name: schema.users.name,
      email: schema.users.email,
    })
    .from(schema.users)
    .where(eq(schema.users.email, email))
    .limit(1)

  if (!userFromEmail) {
    return
  }

  const code = randomBytes(32).toString('hex')
  const codeHash = hashToken(code)

  const expiresAt = new Date(Date.now() + 1000 * 60 * 60) // 1 hour

  await db.insert(schema.tokens).values({
    tokenHash: codeHash,
    type: 'password_recover',
    userId: userFromEmail.id,
    expiresAt,
  })

  await emails.sendRecoverPasswordEmail({
    to: userFromEmail.email,
    code,
    userName: userFromEmail.name,
  })
}
