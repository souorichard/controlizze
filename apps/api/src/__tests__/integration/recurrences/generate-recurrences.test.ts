import { asc, eq, sql } from 'drizzle-orm'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
import { generateRecurrences } from '../../../services/recurrences/generate-recurrences.ts'
import { cleanDatabase } from '../../helpers/db.ts'
import {
  makeCategory,
  makeMember,
  makeOrganization,
  makeRecurrence,
  makeTransaction,
  makeUser,
} from '../../helpers/factories.ts'

const reportDate = new Date('2026-07-15T15:00:00.000Z')
const previousDay = new Date('2026-07-14T15:00:00.000Z')
const nextDay = new Date('2026-07-16T15:00:00.000Z')
beforeEach(async () => {
  vi.stubEnv('TZ', 'UTC')
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(reportDate)
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
  await cleanDatabase()
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
  vi.unstubAllEnvs()
})

async function setupOrganization() {
  const user = await makeUser()
  const org = await makeOrganization(user.id)
  const category = await makeCategory(user.id, org.id)

  return {
    user,
    org,
    createRecurrence: (overrides?: Parameters<typeof makeRecurrence>[3]) =>
      makeRecurrence(user.id, org.id, category.id, {
        startDate: previousDay,
        nextExecutionDate: reportDate,
        frequency: 'daily',
        ...overrides,
      }),
  }
}

async function readSchedule(id: string) {
  const [recurrence] = await db
    .select({
      status: schema.recurrences.status,
      lastGeneratedAt: schema.recurrences.lastGeneratedAt,
      nextExecutionDate: schema.recurrences.nextExecutionDate,
    })
    .from(schema.recurrences)
    .where(eq(schema.recurrences.id, id))

  return recurrence
}

it('generates only active occurrences due at the cutoff and advances their schedule', async () => {
  const { createRecurrence } = await setupOrganization()
  const due = await createRecurrence({
    title: 'Utility bill',
    description: 'Monthly utility charge',
    type: 'expense',
    amount: 12345,
  })
  const future = await createRecurrence({
    nextExecutionDate: new Date('2026-07-15T15:00:00.001Z'),
  })
  const paused = await createRecurrence({
    status: 'paused',
    nextExecutionDate: previousDay,
  })
  const canceled = await createRecurrence({
    status: 'canceled',
    nextExecutionDate: previousDay,
  })

  await expect(generateRecurrences()).resolves.toBe(1)
  expect(await db.select().from(schema.transactions)).toMatchObject([
    {
      title: due.title,
      description: due.description,
      type: due.type,
      amount: due.amount,
      status: 'pending',
      transactionDate: reportDate,
      recurrenceId: due.id,
      categoryId: due.categoryId,
      orgId: due.orgId,
      ownerId: due.ownerId,
    },
  ])
  expect(await readSchedule(due.id)).toEqual({
    status: 'active',
    lastGeneratedAt: reportDate,
    nextExecutionDate: nextDay,
  })
  for (const recurrence of [future, paused, canceled]) {
    expect(await readSchedule(recurrence.id)).toMatchObject({
      lastGeneratedAt: null,
      nextExecutionDate: recurrence.nextExecutionDate,
    })
  }
  await expect(generateRecurrences()).resolves.toBe(0)
  expect(await db.select().from(schema.transactions)).toHaveLength(1)
})

it.each([
  { authorRole: 'member' },
  { authorRole: 'billing' },
  { authorRole: null },
] as const)('keeps generating with the persisted author when its role is $authorRole', async ({
  authorRole,
}) => {
  const { user, org, createRecurrence } = await setupOrganization()
  const author = await makeUser({ email: 'author@example.com' })
  if (authorRole) await makeMember(author.id, org.id, authorRole)
  const ownerId = authorRole ? author.id : null
  const recurrence = await createRecurrence({
    ownerId,
    lastGeneratedAt: previousDay,
  })
  const previous = await makeTransaction(user.id, org.id, {
    ownerId,
    recurrenceId: recurrence.id,
    transactionDate: previousDay,
  })

  await expect(generateRecurrences()).resolves.toBe(1)
  await expect(generateRecurrences()).resolves.toBe(0)

  expect(
    await db
      .select()
      .from(schema.transactions)
      .orderBy(asc(schema.transactions.transactionDate)),
  ).toEqual([
    previous,
    expect.objectContaining({
      ownerId,
      orgId: org.id,
      recurrenceId: recurrence.id,
      transactionDate: reportDate,
      status: 'pending',
    }),
  ])
  expect(await db.select().from(schema.recurrences)).toEqual([
    { ...recurrence, lastGeneratedAt: reportDate, nextExecutionDate: nextDay },
  ])
})

it('recovers overdue occurrences in chronological order through the cutoff', async () => {
  const { createRecurrence } = await setupOrganization()
  const firstDue = new Date('2026-07-12T15:00:00.000Z')
  const recurrence = await createRecurrence({
    startDate: firstDue,
    nextExecutionDate: firstDue,
  })

  await expect(generateRecurrences()).resolves.toBe(4)
  await expect(generateRecurrences()).resolves.toBe(0)
  expect(await readSchedule(recurrence.id)).toMatchObject({
    lastGeneratedAt: reportDate,
    nextExecutionDate: nextDay,
  })
  expect(
    await db
      .select({ transactionDate: schema.transactions.transactionDate })
      .from(schema.transactions)
      .orderBy(asc(schema.transactions.transactionDate)),
  ).toEqual(
    [12, 13, 14, 15].map((day) => ({
      transactionDate: new Date(Date.UTC(2026, 6, day, 15)),
    })),
  )
})

it('caps the total recovery at 100 occurrences per run without dropping the remaining backlog', async () => {
  const { createRecurrence } = await setupOrganization()
  const firstDue = new Date('2026-07-01T15:00:00.000Z')
  for (let index = 0; index < 11; index++) {
    await createRecurrence({ startDate: firstDue, nextExecutionDate: firstDue })
  }

  await expect(generateRecurrences()).resolves.toBe(100)
  await expect(generateRecurrences()).resolves.toBe(60)
  await expect(generateRecurrences()).resolves.toBe(5)
  await expect(generateRecurrences()).resolves.toBe(0)
  expect(await db.select().from(schema.transactions)).toHaveLength(165)
})

it('recovers the final occurrence at the inclusive end date and leaves the exhausted schedule out of later runs', async () => {
  const { createRecurrence } = await setupOrganization()
  const firstDue = new Date('2026-07-13T15:00:00.000Z')
  const recurrence = await createRecurrence({
    startDate: firstDue,
    nextExecutionDate: firstDue,
    endDate: previousDay,
  })

  await expect(generateRecurrences()).resolves.toBe(2)
  const transactions = vi.spyOn(db, 'transaction')
  vi.setSystemTime(nextDay)
  await expect(generateRecurrences()).resolves.toBe(0)
  expect(transactions).not.toHaveBeenCalled()
  expect(await readSchedule(recurrence.id)).toEqual({
    status: 'active',
    lastGeneratedAt: previousDay,
    nextExecutionDate: reportDate,
  })
  expect(await db.select().from(schema.transactions)).toHaveLength(2)
})

it.each([
  0, -1,
])('leaves a legacy interval of %s unchanged and processes other schedules', async (interval) => {
  const { createRecurrence } = await setupOrganization()
  const invalid = await createRecurrence({ interval })
  const valid = await createRecurrence()
  const transactions = vi.spyOn(db, 'transaction')

  await expect(generateRecurrences()).resolves.toBe(1)
  expect(transactions).toHaveBeenCalledTimes(1)
  expect(await db.select().from(schema.transactions)).toMatchObject([
    { recurrenceId: valid.id, transactionDate: reportDate },
  ])
  expect(await readSchedule(invalid.id)).toMatchObject({
    lastGeneratedAt: null,
    nextExecutionDate: reportDate,
  })
})

it('uses the original monthly day while recovering missed occurrences', async () => {
  vi.setSystemTime(new Date('2026-03-31T15:00:00.000Z'))
  const { createRecurrence } = await setupOrganization()
  const startDate = new Date('2026-01-31T15:00:00.000Z')
  const february = new Date('2026-02-28T15:00:00.000Z')
  const march = new Date('2026-03-31T15:00:00.000Z')
  const recurrence = await createRecurrence({
    startDate,
    frequency: 'monthly',
    lastGeneratedAt: startDate,
    nextExecutionDate: february,
  })

  await expect(generateRecurrences()).resolves.toBe(2)
  expect(await readSchedule(recurrence.id)).toMatchObject({
    lastGeneratedAt: march,
    nextExecutionDate: new Date('2026-04-30T15:00:00.000Z'),
  })
  expect(
    await db
      .select({ transactionDate: schema.transactions.transactionDate })
      .from(schema.transactions)
      .orderBy(asc(schema.transactions.transactionDate)),
  ).toEqual([{ transactionDate: february }, { transactionDate: march }])
})

it('keeps an existing occurrence and reports the conflict without advancing the schedule', async () => {
  const { user, org, createRecurrence } = await setupOrganization()
  const recurrence = await createRecurrence()
  const existing = await makeTransaction(user.id, org.id, {
    recurrenceId: recurrence.id,
    transactionDate: reportDate,
  })

  await expect(generateRecurrences()).resolves.toBe(0)
  expect(await readSchedule(recurrence.id)).toMatchObject({
    lastGeneratedAt: null,
    nextExecutionDate: reportDate,
  })
  expect(await db.select().from(schema.transactions)).toEqual([existing])
  const errors = vi.mocked(console.error).mock.calls
  expect(errors).toHaveLength(1)
  expect(errors[0][0]).toBe(
    `[RecurrencesJob] Occurrence already exists for recurrence ${recurrence.id}:`,
  )
  expect(errors[0][1]).toEqual(reportDate)
})

it('commits recovered occurrences before a conflict and keeps the cursor at the occupied slot', async () => {
  const { user, org, createRecurrence } = await setupOrganization()
  const firstDue = new Date('2026-07-13T15:00:00.000Z')
  const recurrence = await createRecurrence({
    startDate: firstDue,
    nextExecutionDate: firstDue,
  })
  const existing = await makeTransaction(user.id, org.id, {
    recurrenceId: recurrence.id,
    amount: 777,
    transactionDate: previousDay,
  })

  await expect(generateRecurrences()).resolves.toBe(1)
  await expect(generateRecurrences()).resolves.toBe(0)
  expect(console.error).toHaveBeenCalledTimes(2)
  expect(await readSchedule(recurrence.id)).toMatchObject({
    lastGeneratedAt: firstDue,
    nextExecutionDate: previousDay,
  })
  const entries = await db
    .select()
    .from(schema.transactions)
    .orderBy(asc(schema.transactions.transactionDate))
  expect(entries).toHaveLength(2)
  expect(entries[0]).toMatchObject({
    recurrenceId: recurrence.id,
    transactionDate: firstDue,
  })
  expect(entries[1]).toEqual(existing)
})

it('rolls back a failed occurrence, continues the batch and retries it on the next run', async () => {
  const { createRecurrence } = await setupOrganization()
  const first = await createRecurrence()
  const second = await createRecurrence()
  const failure = new Error('Occurrence transaction failed')
  const transaction = db.transaction.bind(db)
  const transactions = vi
    .spyOn(db, 'transaction')
    .mockImplementationOnce((run) =>
      transaction(async (tx) => {
        await run(tx)
        throw failure
      }),
    )

  await expect(generateRecurrences()).resolves.toBe(1)
  expect(transactions).toHaveBeenCalledTimes(2)
  transactions.mockRestore()

  const entries = await db.select().from(schema.transactions)
  expect(entries).toHaveLength(1)
  const succeeded = entries[0].recurrenceId
  expect([first.id, second.id]).toContain(succeeded)
  const failed = succeeded === first.id ? second.id : first.id
  expect(console.error).toHaveBeenCalledExactlyOnceWith(
    `[RecurrencesJob] Failed to generate recurrence ${failed}:`,
    failure,
  )
  expect(await readSchedule(failed)).toMatchObject({
    lastGeneratedAt: null,
    nextExecutionDate: reportDate,
  })

  await expect(generateRecurrences()).resolves.toBe(1)
  await expect(generateRecurrences()).resolves.toBe(0)
  expect(await db.select().from(schema.transactions)).toHaveLength(2)
  for (const recurrence of [first, second]) {
    expect(await readSchedule(recurrence.id)).toMatchObject({
      lastGeneratedAt: reportDate,
      nextExecutionDate: nextDay,
    })
  }
})

it('skips a row locked by another connection and processes other occurrences', async () => {
  const { createRecurrence } = await setupOrganization()
  const locked = await createRecurrence()
  const available = await createRecurrence()
  const locker = await db.$client.connect()
  const transaction = db.transaction.bind(db)
  const transactions = vi
    .spyOn(db, 'transaction')
    .mockImplementation((run, config) =>
      transaction(async (tx) => {
        await tx.execute(sql`SET LOCAL lock_timeout = '1s'`)
        return run(tx)
      }, config),
    )

  try {
    await locker.query('BEGIN')
    await locker.query('SELECT id FROM recurrences WHERE id = $1 FOR UPDATE', [
      locked.id,
    ])

    await expect(generateRecurrences()).resolves.toBe(1)
    expect(console.error).not.toHaveBeenCalled()
    expect(await db.select().from(schema.transactions)).toMatchObject([
      { recurrenceId: available.id, transactionDate: reportDate },
    ])
    expect(await readSchedule(locked.id)).toMatchObject({
      lastGeneratedAt: null,
      nextExecutionDate: reportDate,
    })
  } finally {
    transactions.mockRestore()
    try {
      await locker.query('ROLLBACK')
    } finally {
      locker.release()
    }
  }

  await expect(generateRecurrences()).resolves.toBe(1)
  expect(await db.select().from(schema.transactions)).toHaveLength(2)
})

it('skips a stale candidate after another runner reaches the recovery limit', async () => {
  const { createRecurrence } = await setupOrganization()
  const firstDue = new Date('2026-07-01T15:00:00.000Z')
  const recurrence = await createRecurrence({
    startDate: firstDue,
    nextExecutionDate: firstDue,
  })
  const bothSelected = Promise.withResolvers<void>()
  const firstCommitted = Promise.withResolvers<void>()
  const transaction = db.transaction.bind(db)
  const transactions = vi
    .spyOn(db, 'transaction')
    .mockImplementationOnce(async (run, config) => {
      await bothSelected.promise
      try {
        return await transaction(run, config)
      } finally {
        firstCommitted.resolve()
      }
    })
    .mockImplementationOnce(async (run, config) => {
      bothSelected.resolve()
      await firstCommitted.promise
      return transaction(run, config)
    })

  try {
    const results = await Promise.all([
      generateRecurrences(),
      generateRecurrences(),
    ])

    expect(results.sort((a, b) => a - b)).toEqual([0, 10])
    expect(console.error).not.toHaveBeenCalled()
  } finally {
    transactions.mockRestore()
  }

  expect(await db.select().from(schema.transactions)).toHaveLength(10)
  expect(await readSchedule(recurrence.id)).toMatchObject({
    lastGeneratedAt: new Date('2026-07-10T15:00:00.000Z'),
    nextExecutionDate: new Date('2026-07-11T15:00:00.000Z'),
  })

  await expect(generateRecurrences()).resolves.toBe(5)
  await expect(generateRecurrences()).resolves.toBe(0)
  expect(await db.select().from(schema.transactions)).toHaveLength(15)
})

it.each([
  {
    change: 'paused',
    statement: "UPDATE recurrences SET status = 'paused' WHERE id = $1",
    args: [],
    schedule: {
      status: 'paused',
      lastGeneratedAt: null,
      nextExecutionDate: reportDate,
    },
    entries: [],
  },
  {
    change: 'deleted',
    statement: 'DELETE FROM recurrences WHERE id = $1',
    args: [],
    schedule: undefined,
    entries: [],
  },
  {
    change: 'moved to another overdue slot',
    statement: 'UPDATE recurrences SET next_execution_date = $2 WHERE id = $1',
    args: [previousDay],
    schedule: {
      status: 'active',
      lastGeneratedAt: null,
      nextExecutionDate: previousDay,
    },
    entries: [],
  },
  {
    change: 'moved to a future slot',
    statement: 'UPDATE recurrences SET next_execution_date = $2 WHERE id = $1',
    args: [nextDay],
    schedule: {
      status: 'active',
      lastGeneratedAt: null,
      nextExecutionDate: nextDay,
    },
    entries: [],
  },
  {
    change: 'ended before the expected slot',
    statement: 'UPDATE recurrences SET end_date = $2 WHERE id = $1',
    args: [new Date('2026-07-15T14:59:59.999Z')],
    schedule: {
      status: 'active',
      lastGeneratedAt: null,
      nextExecutionDate: reportDate,
    },
    entries: [],
  },
  {
    change: 'edited without changing the slot',
    statement:
      'UPDATE recurrences SET title = $2, amount = $3, interval = $4 WHERE id = $1',
    args: ['Edited recurrence', 4321, 2],
    schedule: {
      status: 'active',
      lastGeneratedAt: reportDate,
      nextExecutionDate: new Date('2026-07-17T15:00:00.000Z'),
    },
    entries: [
      {
        title: 'Edited recurrence',
        amount: 4321,
        status: 'pending',
        transactionDate: reportDate,
      },
    ],
  },
])('revalidates a candidate $change after selection', async ({
  statement,
  args,
  schedule,
  entries,
}) => {
  const { createRecurrence } = await setupOrganization()
  const recurrence = await createRecurrence()
  const writer = await db.$client.connect()
  const transaction = db.transaction.bind(db)
  const transactions = vi
    .spyOn(db, 'transaction')
    .mockImplementationOnce(async (run, config) => {
      await writer.query(statement, [recurrence.id, ...args])
      return transaction(run, config)
    })

  try {
    await expect(generateRecurrences()).resolves.toBe(entries.length)
    expect(transactions).toHaveBeenCalledTimes(1)
    expect(console.error).not.toHaveBeenCalled()
  } finally {
    transactions.mockRestore()
    writer.release()
  }

  expect(await readSchedule(recurrence.id)).toEqual(schedule)
  expect(await db.select().from(schema.transactions)).toMatchObject(
    entries.map((entry) => ({ ...entry, recurrenceId: recurrence.id })),
  )
})
