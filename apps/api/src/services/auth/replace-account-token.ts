import { randomBytes } from 'node:crypto'
import { and, eq } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { hashToken } from '../../utils/hash-token.ts'

interface ReplaceAccountTokenOptions {
  email: (typeof schema.users.$inferSelect)['email']
  type: (typeof schema.tokens.$inferSelect)['type']
}

export async function replaceAccountToken({
  email,
  type,
}: ReplaceAccountTokenOptions) {
  const { users, tokens } = schema
  return db.transaction(async (tx) => {
    const [user] = await tx
      .select({
        id: users.id,
        name: users.name,
        emailVerifiedAt: users.emailVerifiedAt,
      })
      .from(users)
      .where(eq(users.email, email))
      .for('update')

    if (!user || (type === 'email_verification' && user.emailVerifiedAt)) {
      return
    }

    await tx
      .delete(tokens)
      .where(and(eq(tokens.userId, user.id), eq(tokens.type, type)))

    const code = randomBytes(32).toString('hex')
    await tx.insert(tokens).values({
      userId: user.id,
      type,
      tokenHash: hashToken(code),
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    })

    return { to: email, code, userName: user.name }
  })
}
