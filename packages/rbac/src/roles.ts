import { z } from 'zod'

export const roleValues = ['admin', 'member', 'billing'] as const

export const roleSchema = z.enum(roleValues)

export type Role = z.infer<typeof roleSchema>
