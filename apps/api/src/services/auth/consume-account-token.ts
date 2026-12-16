import { and, eq, gt } from 'drizzle-orm'
import type { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { BadRequestError } from '../../http/errors/bad-request-error.ts'

export async function consumeAccountToken(
  transaction: Pick<typeof db, 'select' | 'delete'>,
  tokenHash: string,
  type: (typeof schema.tokens.$inferSelect)['type'],
) {
  const { tokens, users } = schema
  const token = and(eq(tokens.tokenHash, tokenHash), eq(tokens.type, type))

  // Acquire locks in the same order as token replacement.
  const [account] = await transaction
    .select({ id: users.id })
    .from(users)
    .innerJoin(tokens, eq(tokens.userId, users.id))
    .where(and(token, gt(tokens.expiresAt, new Date())))
    .for('update', { of: users })

  if (!account) {
    throw new BadRequestError('Invalid or expired token')
  }

  const [consumedToken] = await transaction
    .delete(tokens)
    .where(
      and(
        token,
        eq(tokens.userId, account.id),
        gt(tokens.expiresAt, new Date()),
      ),
    )
    .returning({ userId: tokens.userId })

  if (!consumedToken) {
    throw new BadRequestError('Invalid or expired token')
  }

  return consumedToken
}
