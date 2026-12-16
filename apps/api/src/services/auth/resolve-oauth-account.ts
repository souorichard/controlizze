import { and, eq } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { ConflictError } from '../../http/errors/conflict-error.ts'

type OAuthAccount = typeof schema.authAccounts.$inferSelect
type User = typeof schema.users.$inferSelect

interface ResolveOAuthAccountOptions
  extends Pick<OAuthAccount, 'provider' | 'providerAccountId'> {
  name?: User['name']
  avatarUrl?: User['avatarUrl']
  getVerifiedEmail: () => string | Promise<string>
}

export async function resolveOAuthAccount({
  provider,
  providerAccountId,
  name,
  avatarUrl,
  getVerifiedEmail,
}: ResolveOAuthAccountOptions) {
  const { authAccounts, users } = schema
  const accountQuery = db
    .select({ userId: authAccounts.userId })
    .from(authAccounts)
    .where(
      and(
        eq(authAccounts.provider, provider),
        eq(authAccounts.providerAccountId, providerAccountId),
      ),
    )
    .limit(1)

  const [linkedAccount] = await accountQuery.execute()
  if (linkedAccount) return linkedAccount.userId

  const email = await getVerifiedEmail()

  try {
    return await db.transaction(async (tx) => {
      const [user] = await tx
        .insert(users)
        .values({ name, email, avatarUrl })
        .onConflictDoNothing({ target: users.email })
        .returning({ id: users.id })

      if (!user) {
        throw new ConflictError('A user with this email already exists')
      }

      const [account] = await tx
        .insert(authAccounts)
        .values({ provider, providerAccountId, userId: user.id })
        .onConflictDoNothing({
          target: [authAccounts.provider, authAccounts.providerAccountId],
        })
        .returning({ id: authAccounts.id })

      if (!account) {
        throw new ConflictError('This OAuth account is already linked')
      }

      return user.id
    })
  } catch (error) {
    if (!(error instanceof ConflictError)) throw error

    const [account] = await accountQuery.execute()
    if (!account) throw error

    return account.userId
  }
}
