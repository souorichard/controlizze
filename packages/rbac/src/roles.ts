import { z } from 'zod'

export const roleValues = ['owner', 'admin', 'member'] as const

export const roleSchema = z.enum(roleValues)

export type Role = z.infer<typeof roleSchema>
