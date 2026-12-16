import { hash } from 'bcryptjs'
import { eq } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { hashToken } from '../../utils/hash-token.ts'
import { consumeAccountToken } from './consume-account-token.ts'

interface ResetPasswordOptions {
  code: string
  password: string
}

export async function resetPassword({ code, password }: ResetPasswordOptions) {
  const codeHash = hashToken(code)

  await db.transaction(async (tx) => {
    const { userId } = await consumeAccountToken(
      tx,
      codeHash,
      'password_recover',
    )

    const passwordHash = await hash(password, 8)

    await tx
      .update(schema.users)
      .set({
        passwordHash,
      })
      .where(eq(schema.users.id, userId))
  })
}
