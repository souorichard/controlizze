import { sql } from 'drizzle-orm'
import {
  foreignKey,
  index,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core'
import { uuidv7 } from 'uuidv7'
import { billingCycleEnum, planEnum, roleEnum } from './enums.ts'
import { members } from './members.ts'
import { users } from './users.ts'

export const organizations = pgTable(
  'organizations',
  {
    id: uuid()
      .primaryKey()
      .$defaultFn(() => uuidv7()),

    name: text().notNull(),
    slug: text().notNull(),

    description: text(),

    avatarUrl: text(),
    avatarKey: text(),

    plan: planEnum().notNull().default('free'),
    billingCycle: billingCycleEnum().default('monthly'),

    ownerId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),

    ownerMembershipRole: roleEnum()
      .notNull()
      .generatedAlwaysAs(sql`'admin'::public.role_enum`),

    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique('organizations_slug_unique').on(table.slug),
    index('organizations_owner_id_idx').on(table.ownerId),
    // The migration marks this FK DEFERRABLE INITIALLY DEFERRED.
    foreignKey({
      name: 'organizations_owner_admin_membership_fk',
      columns: [table.id, table.ownerId, table.ownerMembershipRole],
      foreignColumns: [members.orgId, members.userId, members.role],
    }),
  ],
)
