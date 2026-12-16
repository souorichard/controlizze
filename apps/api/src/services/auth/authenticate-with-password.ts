import { compare } from 'bcryptjs'
import { eq } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import { BadRequestError } from '../../http/errors/bad-request-error.ts'
import { ForbiddenError } from '../../http/errors/forbidden-error.ts'
import { isEmailVerificationRequired } from '../../utils/is-email-verification-required.ts'

// Match the bcrypt cost used when storing passwords.
const dummyPasswordHash =
  '$2b$08$/yrEYI4qx0v70qhB77xqlOiyWwcU2FSRIxtKhUVTBK3q3D8Nlc6ki'

interface AuthenticateWithPasswordOptions {
  email: (typeof schema.users.$inferSelect)['email']
  password: string
}

export async function authenticateWithPassword({
  email,
  password,
}: AuthenticateWithPasswordOptions) {
  const [userFromEmail] = await db
    .select({
      id: schema.users.id,
      passwordHash: schema.users.passwordHash,
      emailVerifiedAt: schema.users.emailVerifiedAt,
      createdAt: schema.users.createdAt,
    })
    .from(schema.users)
    .where(eq(schema.users.email, email))
    .limit(1)

  const passwordMatches = await compare(
    password,
    userFromEmail?.passwordHash ?? dummyPasswordHash,
  )

  if (!userFromEmail?.passwordHash || !passwordMatches) {
    throw new BadRequestError('Invalid credentials')
  }

  if (isEmailVerificationRequired(userFromEmail)) {
    throw new ForbiddenError('Email verification is required')
  }

  return userFromEmail.id
}
