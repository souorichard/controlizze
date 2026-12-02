import { roleValues } from '@controlizze/rbac'
import { pgEnum } from 'drizzle-orm/pg-core'

export const accountProviderEnum = pgEnum('account_enum', ['google', 'github'])

export const tokenTypeEnum = pgEnum('token_type_enum', [
  'password_recover',
  'email_verification',
])

export const roleEnum = pgEnum('role_enum', roleValues)

export const planEnum = pgEnum('plan_enum', ['free', 'pro'])

export const billingCycleEnum = pgEnum('billing_cycle', ['monthly', 'yearly'])

export const typeEnum = pgEnum('type_enum', ['expense', 'income'])

export const statusEnum = pgEnum('status_enum', ['pending', 'paid', 'canceled'])

export const recurrencesStatusEnum = pgEnum('recurrences_status_enum', [
  'active',
  'paused',
  'canceled',
])

export const frequencyEnum = pgEnum('frequency_enum', [
  'daily',
  'weekly',
  'monthly',
  'yearly',
])

export const inviteStatusEnum = pgEnum('invite_status_enum', [
  'pending',
  'accepted',
  'rejected',
  'expired',
])
