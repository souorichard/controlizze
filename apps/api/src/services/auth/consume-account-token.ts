import { and, eq, gt } from 'drizzle-orm'
import type { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { BadRequestError } from '../../http/errors/bad-request-error.ts'

export async function consumeAccountToken(
  transaction: Pick<typeof db, 'delete'>,
  tokenHash: string,
  type: (typeof schema.tokens.$inferSelect)['type'],
) {
  const { tokens } = schema
  const [consumedToken] = await transaction
    .delete(tokens)
    .where(
      and(
        eq(tokens.tokenHash, tokenHash),
        eq(tokens.type, type),
        gt(tokens.expiresAt, new Date()),
      ),
    )
    .returning({ userId: tokens.userId })

  if (!consumedToken) {
    throw new BadRequestError('Invalid or expired token')
  }

  return consumedToken
}
