import type { Role } from '@controlizze/rbac'
import { sql } from 'drizzle-orm'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
import { createTestApp } from '../../helpers/app.ts'
import { cleanDatabase } from '../../helpers/db.ts'
import {
  makeCategory,
  makeMember,
  makeOrganization,
  makeRecurrence,
  makeTransaction,
  makeUser,
} from '../../helpers/factories.ts'

const writes = [
  {
    method: 'POST',
    message: 'You do not have permission to create recurrences',
  },
  {
    method: 'PUT',
    message: 'You do not have permission to update this recurrence',
  },
  {
    method: 'PATCH',
    message: 'You do not have permission to update this recurrence',
  },
  {
    method: 'DELETE',
    message: 'You do not have permission to delete this recurrence',
  },
] as const

const [create, replace, changeStatus, remove] = writes
const existingRecordWrites = [replace, changeStatus, remove]
const startDate = new Date('2026-06-15T15:00:00.000Z')
const reportDate = new Date('2026-07-15T15:00:00.000Z')
const unknownId = '00000000-0000-0000-0000-000000000000'

type RecurrenceWrite = (typeof writes)[number]
type Context = Awaited<ReturnType<typeof setup>>
type Response = Awaited<ReturnType<typeof writeRecurrence>>

let app: Awaited<ReturnType<typeof createTestApp>>

beforeEach(async () => {
  await cleanDatabase()
  app = await createTestApp()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(reportDate)
})

afterEach(async () => {
  vi.restoreAllMocks()
  vi.useRealTimers()
  await app.close()
})

async function setup(role: Role = 'admin', hasAuthor = true) {
  const owner = await makeUser()
  const actor = await makeUser({ email: 'actor@example.com' })
  const org = await makeOrganization(owner.id)
  const membership = await makeMember(actor.id, org.id, role)
  const category = await makeCategory(owner.id, org.id)
  const recurrence = await makeRecurrence(owner.id, org.id, category.id, {
    ownerId: hasAuthor ? owner.id : null,
    startDate,
    lastGeneratedAt: startDate,
    nextExecutionDate: reportDate,
  })
  const transaction = await makeTransaction(owner.id, org.id, {
    ownerId: recurrence.ownerId,
    categoryId: category.id,
    recurrenceId: recurrence.id,
    transactionDate: startDate,
  })

  return { owner, actor, org, membership, category, recurrence, transaction }
}

function authorization(userId: string) {
  return { authorization: `Bearer ${app.jwt.sign({ sub: userId })}` }
}

function writeRecurrence(
  { method }: RecurrenceWrite,
  { actor, org, category, recurrence }: Context,
  id = recurrence.id,
) {
  const list = `/orgs/${org.slug}/recurrences`
  const detail = `${list}/${id}`
  const details = {
    title: 'Monthly renewal',
    type: 'income',
    categoryId: category.id,
    amount: 25.59,
    status: 'active',
    frequency: 'monthly',
    interval: 1,
    startDate: startDate.toISOString(),
  }
  return app.inject({
    method,
    url: { POST: list, PUT: detail, PATCH: `${detail}/status`, DELETE: detail }[
      method
    ],
    headers: authorization(actor.id),
    payload: {
      POST: details,
      PUT: details,
      PATCH: { status: 'paused' },
      DELETE: undefined,
    }[method],
  })
}

function changeMembership(
  { owner, org, membership }: Context,
  role: 'member' | 'billing' | null,
) {
  return app.inject({
    method: role ? 'PUT' : 'DELETE',
    url: `/orgs/${org.slug}/members/${membership.id}`,
    headers: authorization(owner.id),
    payload: role ? { role } : undefined,
  })
}

async function readFinancialState() {
  const { recurrences, transactions } = schema
  return {
    recurrences: await db.select().from(recurrences).orderBy(recurrences.id),
    transactions: await db.select().from(transactions).orderBy(transactions.id),
  }
}

async function runInLockOrder(
  startFirst: () => Promise<Response>,
  startSecond: () => Promise<Response>,
) {
  const firstWrite = Promise.withResolvers<number>()
  const commitFirst = Promise.withResolvers<void>()
  const transact = db.transaction.bind(db)
  const spy = vi
    .spyOn(db, 'transaction')
    .mockImplementationOnce((run, config) =>
      transact(async (tx) => {
        const {
          rows: [session],
        } = await tx.execute<{ pid: number }>(
          sql`select pg_backend_pid() as pid`,
        )
        const result = await run(tx)
        firstWrite.resolve(session.pid)
        await commitFirst.promise
        return result
      }, config),
    )

  const first = startFirst()
  let second: Promise<Response> | undefined
  try {
    const pid = await Promise.race([
      firstWrite.promise,
      first.then(({ statusCode }) => {
        throw new Error(
          `First request finished before holding its transaction: ${statusCode}`,
        )
      }),
    ])
    second = startSecond()
    await expect
      .poll(async () => {
        const {
          rows: [activity],
        } = await db.execute<{ blocked: boolean }>(sql`
        select exists (
          select 1 from pg_stat_activity where ${pid} = any(pg_blocking_pids(pid))
        ) as blocked
      `)
        return activity.blocked
      })
      .toBe(true)
  } finally {
    commitFirst.resolve()
    await Promise.allSettled([first, second])
    spy.mockRestore()
  }
  return Promise.all([first, second])
}

function expectForbidden(response: Response, message: string) {
  expect(response.statusCode).toBe(403)
  expect(response.json()).toEqual({ message })
}

describe.each(
  writes,
)('$method recurrence authorization under lock', (write) => {
  it.each([
    { change: 'a downgrade to member', role: 'member' },
    { change: 'a downgrade to billing', role: 'billing' },
    { change: 'membership removal', role: null },
  ] as const)('rejects the queued write after $change', async ({ role }) => {
    const context = await setup()
    const before = await readFinancialState()
    const [membership, recurrenceWrite] = await runInLockOrder(
      () => changeMembership(context, role),
      () => writeRecurrence(write, context),
    )

    expect(membership.statusCode).toBe(204)
    expectForbidden(
      recurrenceWrite,
      role ? write.message : 'You are not a member of this organization',
    )
    expect(await readFinancialState()).toEqual(before)
  })

  it('lets a non-owner admin commit if the recurrence write holds the lock first', async () => {
    const context = await setup()
    const { actor, recurrence, transaction } = context
    const [recurrenceWrite, membership] = await runInLockOrder(
      () => writeRecurrence(write, context),
      () => changeMembership(context, 'billing'),
    )
    const stored = await readFinancialState()

    expect(membership.statusCode).toBe(204)
    if (write.method === 'POST') {
      expect(recurrenceWrite.statusCode).toBe(201)
      const { recurrenceId } = recurrenceWrite.json<{ recurrenceId: string }>()
      expect(stored.recurrences).toHaveLength(2)
      expect(stored.recurrences).toContainEqual(recurrence)
      expect(stored.recurrences).toContainEqual(
        expect.objectContaining({
          id: recurrenceId,
          ownerId: actor.id,
          amount: 2559,
          lastGeneratedAt: startDate,
          nextExecutionDate: reportDate,
        }),
      )
      expect(stored.transactions).toHaveLength(2)
      expect(stored.transactions).toContainEqual(transaction)
      expect(stored.transactions).toContainEqual(
        expect.objectContaining({
          recurrenceId,
          ownerId: actor.id,
          transactionDate: startDate,
          status: 'pending',
        }),
      )
    } else {
      expect(recurrenceWrite.statusCode).toBe(204)
      expect(recurrenceWrite.body).toBe('')

      if (write.method === 'PUT') {
        expect(stored.recurrences).toEqual([
          { ...recurrence, title: 'Monthly renewal', amount: 2559 },
        ])
        expect(stored.transactions).toEqual([transaction])
      } else if (write.method === 'PATCH') {
        expect(stored.recurrences).toEqual([
          { ...recurrence, status: 'paused' },
        ])
        expect(stored.transactions).toEqual([transaction])
      } else {
        expect(stored.recurrences).toEqual([])
        expect(stored.transactions).toEqual([
          { ...transaction, recurrenceId: null },
        ])
      }
    }
  })
})

it.each([
  { role: 'member', readStatus: 200 },
  { role: 'billing', readStatus: 403 },
] as const)('uses the $role permissions for reads and rejects writes before loading the target', async ({
  role,
  readStatus,
}) => {
  const context = await setup(role)
  const { actor, org, recurrence } = context
  const before = await readFinancialState()
  const transact = vi.spyOn(db, 'transaction')
  const url = `/orgs/${org.slug}/recurrences`

  for (const path of [url, `${url}/${recurrence.id}`]) {
    const response = await app.inject({
      url: path,
      headers: authorization(actor.id),
    })
    expect(response.statusCode).toBe(readStatus)
  }
  for (const write of writes) {
    expectForbidden(await writeRecurrence(write, context), write.message)
  }
  for (const write of existingRecordWrites) {
    expectForbidden(
      await writeRecurrence(write, context, unknownId),
      write.message,
    )
  }

  expect(transact).not.toHaveBeenCalled()
  expect(await readFinancialState()).toEqual(before)
})

it('returns the same 404 for missing and foreign recurrences when the admin is authorized to write', async () => {
  const context = await setup()
  const other = await makeOrganization(context.owner.id, { slug: 'other-org' })
  const category = await makeCategory(context.owner.id, other.id)
  const recurrence = await makeRecurrence(
    context.owner.id,
    other.id,
    category.id,
  )
  const before = await readFinancialState()

  for (const write of existingRecordWrites) {
    for (const id of [unknownId, recurrence.id]) {
      const response = await writeRecurrence(write, context, id)
      expect(response.statusCode).toBe(404)
      expect(response.json()).toEqual({ message: 'Recurrence not found' })
    }
  }
  expect(await readFinancialState()).toEqual(before)
})

it('allows a non-owner admin to manage a recurrence without an author', async () => {
  const context = await setup('admin', false)

  expect((await writeRecurrence(replace, context)).statusCode).toBe(204)
  expect((await writeRecurrence(changeStatus, context)).statusCode).toBe(204)
  const { recurrences } = await readFinancialState()
  expect(recurrences).toEqual([
    {
      ...context.recurrence,
      title: 'Monthly renewal',
      amount: 2559,
      status: 'paused',
    },
  ])
  expect((await writeRecurrence(remove, context)).statusCode).toBe(204)
  expect(await readFinancialState()).toEqual({
    recurrences: [],
    transactions: [
      { ...context.transaction, ownerId: null, recurrenceId: null },
    ],
  })
})
