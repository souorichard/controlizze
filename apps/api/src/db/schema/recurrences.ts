import { sql } from 'drizzle-orm'
import {
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'
import { uuidv7 } from 'uuidv7'
import { categories } from './categories.ts'
import { frequencyEnum, recurrencesStatusEnum, typeEnum } from './enums.ts'
import { organizations } from './organizations.ts'
import { users } from './users.ts'

export const recurrences = pgTable(
  'recurrences',
  {
    id: uuid()
      .primaryKey()
      .$defaultFn(() => uuidv7()),

    title: text().notNull(),
    description: text(),
    type: typeEnum().notNull().default('expense'),

    categoryId: uuid().references(() => categories.id, {
      onDelete: 'set null',
    }),

    amount: integer().notNull(),
    status: recurrencesStatusEnum().notNull().default('active'),

    frequency: frequencyEnum().notNull().default('monthly'),
    interval: integer().notNull().default(1),

    startDate: timestamp({ withTimezone: true }).notNull(),
    endDate: timestamp({ withTimezone: true }),

    nextExecutionDate: timestamp({ withTimezone: true }).notNull(),
    lastGeneratedAt: timestamp({ withTimezone: true }),

    ownerId: uuid().references(() => users.id, { onDelete: 'set null' }),

    orgId: uuid()
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),

    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('recurrences_owner_id_idx')
      .on(table.ownerId)
      .where(sql`${table.ownerId} is not null`),
    index('recurrences_org_id_idx').on(table.orgId),
    index('recurrences_status_next_execution_date_idx').on(
      table.status,
      table.nextExecutionDate,
    ),
  ],
)
