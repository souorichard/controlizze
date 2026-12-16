import { randomBytes } from 'node:crypto'
import { hash } from 'bcryptjs'
import dayjs from 'dayjs'
import { eq } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { ConflictError } from '../../http/errors/conflict-error.ts'
import { emails } from '../../lib/mail/index.ts'
import { createAvatar } from '../../utils/create-avatar.ts'
import { hashToken } from '../../utils/hash-token.ts'

interface CreateAccountOptions {
  email: (typeof schema.users.$inferSelect)['email']
  name: NonNullable<(typeof schema.users.$inferSelect)['name']>
  password: string
}

export async function createAccount({
  name,
  email,
  password,
}: CreateAccountOptions) {
  const [userWithSameEmail] = await db
    .select({ id: schema.users.id })
    .from(schema.users)
    .where(eq(schema.users.email, email))
    .limit(1)

  if (userWithSameEmail) {
    throw new ConflictError('A user with this email already exists')
  }

  const passwordHash = await hash(password, 8)

  const avatarUrl = createAvatar(name, 'bottts-neutral')

  const code = randomBytes(32).toString('hex')
  const codeHash = hashToken(code)

  await db.transaction(async (tx) => {
    const [user] = await tx
      .insert(schema.users)
      .values({
        name,
        email,
        passwordHash,
        avatarUrl,
      })
      .returning()

    await tx.insert(schema.tokens).values({
      tokenHash: codeHash,
      type: 'email_verification',
      userId: user.id,
      expiresAt: dayjs().add(1, 'hour').toDate(),
    })
  })

  await emails.sendVerifyEmailEmail({
    to: email,
    code,
    userName: name,
  })
}
