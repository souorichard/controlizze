import { eq } from 'drizzle-orm'
import { schema } from '../../db/schema/index.ts'
import { NotFoundError } from '../../http/errors/not-found-error.ts'
import { hashToken } from '../../utils/hash-token.ts'
import { selectInvitesWithOrganization } from './select-invites-with-organization.ts'

interface GetInviteOptions {
  code: string
}

export async function getInvite({ code }: GetInviteOptions) {
  const [invite] = await selectInvitesWithOrganization()
    .where(eq(schema.invites.tokenHash, hashToken(code)))
    .limit(1)

  if (!invite) {
    throw new NotFoundError('Invite not found')
  }

  return invite
}
