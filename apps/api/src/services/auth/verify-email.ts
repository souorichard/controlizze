import { eq } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { hashToken } from '../../utils/hash-token.ts'
import { consumeAccountToken } from './consume-account-token.ts'

interface VerifyEmailOptions {
  code: string
}

export async function verifyEmail({ code }: VerifyEmailOptions) {
  const codeHash = hashToken(code)

  await db.transaction(async (tx) => {
    const { userId } = await consumeAccountToken(
      tx,
      codeHash,
      'email_verification',
    )

    await tx
      .update(schema.users)
      .set({
        emailVerifiedAt: new Date(),
      })
      .where(eq(schema.users.id, userId))
  })
}
