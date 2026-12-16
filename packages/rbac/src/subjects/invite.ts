import z from 'zod'
import { roleSchema } from '../roles.ts'

export const inviteSchema = z.object({
  orgId: z.uuid(),
  role: roleSchema,
  __typename: z.literal('Invite').default('Invite'),
})

export const inviteSubject = z.tuple([
  z.union([
    z.literal('create'),
    z.literal('read'),
    z.literal('revoke'),
    z.literal('manage'),
  ]),
  z.union([z.literal('Invite'), inviteSchema]),
])

export type InviteSubject = z.infer<typeof inviteSubject>
