import { eq } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { schema } from '../../db/schema/index.ts'
import {
  getPendingInviteForUser,
  type InviteRecipientOptions,
} from './get-pending-invite-for-user.ts'

export async function rejectInvite(options: InviteRecipientOptions) {
  const { inviteId } = await getPendingInviteForUser(options)
  await db
    .update(schema.invites)
    .set({ status: 'rejected' })
    .where(eq(schema.invites.id, inviteId))
}
