import z from 'zod'
import { roleSchema } from '../roles.ts'

export const memberSchema = z.object({
  orgId: z.uuid(),
  userId: z.uuid(),
  role: roleSchema,
  __typename: z.literal('Member').default('Member'),
})

export const memberSubject = z.tuple([
  z.union([
    z.literal('create'),
    z.literal('read'),
    z.literal('update'),
    z.literal('delete'),
    z.literal('manage'),
  ]),
  z.union([z.literal('Member'), memberSchema]),
])

export type MemberSubject = z.infer<typeof memberSubject>
