import type { Role } from '@controlizze/rbac'
import { and, eq, sql } from 'drizzle-orm'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
import { getMetricsMonthPeriod } from '../../../services/metrics/get-metrics-month-period.ts'
import { generateRecurrences } from '../../../services/recurrences/generate-recurrences.ts'
import { createTestApp } from '../../helpers/app.ts'
import { cleanDatabase } from '../../helpers/db.ts'
import {
  makeCategory,
  makeInvite,
  makeMember,
  makeOrganization,
  makeRecurrence,
  makeTransaction,
  makeUser,
} from '../../helpers/factories.ts'

const {
  authAccounts,
  categories,
  invites,
  members,
  organizations,
  recurrences,
  tokens,
  transactions,
  users,
} = schema
let app: Awaited<ReturnType<typeof createTestApp>>

beforeEach(async () => {
  app = await createTestApp()
  await cleanDatabase()
})

afterEach(async () => {
  vi.restoreAllMocks()
  await app.close()
})

function request(
  userId: string,
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
  url: string,
  payload?: object,
) {
  return app.inject({
    method,
    url,
    payload,
    headers: { authorization: `Bearer ${app.jwt.sign({ sub: userId })}` },
  })
}

async function setup(authorRole: Role = 'member') {
  const owner = await makeUser()
  const author = await makeUser({ email: 'author@example.com' })
  const org = await makeOrganization(owner.id)
  await makeMember(author.id, org.id, authorRole)
  const category = await makeCategory(author.id, org.id)
  const recurrence = await makeRecurrence(author.id, org.id, category.id)
  const transaction = await makeTransaction(author.id, org.id, {
    categoryId: category.id,
    recurrenceId: recurrence.id,
    transactionDate: getMetricsMonthPeriod(1).start,
  })
  return {
    owner,
    author,
    org,
    category,
    recurrence,
    transaction,
    path: `/orgs/${org.slug}`,
  }
}

it('preserves financial history, metrics and invitations while removing the account credentials', async () => {
  const { owner, author, org, category, recurrence, transaction, path } =
    await setup()
  const recipient = await makeUser({ email: 'recipient@example.com' })
  const { invite, code } = await makeInvite(org.id, author.id, recipient.email)
  const formerOrg = await makeOrganization(owner.id, { slug: 'former-org' })
  const formerTransaction = await makeTransaction(author.id, formerOrg.id)
  await db.insert(authAccounts).values({
    provider: 'github',
    providerAccountId: 'deleted-author',
    userId: author.id,
  })
  await db.insert(tokens).values({
    type: 'password_recover',
    tokenHash: 'deleted-author-token',
    expiresAt: new Date(Date.now() + 60_000),
    userId: author.id,
  })

  const metrics = [
    'transactions-amount?type=expense',
    'transactions-balance',
    'transactions-per-month',
    'monthly-balance',
    'pending-transactions',
    'recent-transactions',
    'top-expense-categories',
  ]
  async function readMetrics() {
    const results = await Promise.all(
      metrics.map((metric) =>
        request(owner.id, 'GET', `${path}/metrics/${metric}`),
      ),
    )
    expect(results.map(({ statusCode }) => statusCode)).toEqual(
      metrics.map(() => 200),
    )
    return results.map((result) => result.json())
  }
  const before = await readMetrics()

  const blocked = await request(owner.id, 'DELETE', '/me')
  expect(blocked.statusCode).toBe(409)
  expect(
    await db
      .select()
      .from(transactions)
      .where(eq(transactions.id, transaction.id)),
  ).toEqual([transaction])

  expect((await request(author.id, 'DELETE', '/me')).statusCode).toBe(204)
  expect(await db.select().from(users).where(eq(users.id, author.id))).toEqual(
    [],
  )
  expect(
    await db.select().from(members).where(eq(members.userId, author.id)),
  ).toEqual([])
  expect(
    await db.select().from(tokens).where(eq(tokens.userId, author.id)),
  ).toEqual([])
  expect(
    await db
      .select()
      .from(authAccounts)
      .where(eq(authAccounts.userId, author.id)),
  ).toEqual([])
  expect(
    await db
      .select()
      .from(transactions)
      .where(eq(transactions.id, transaction.id)),
  ).toEqual([{ ...transaction, ownerId: null }])
  expect(
    await db
      .select()
      .from(transactions)
      .where(eq(transactions.id, formerTransaction.id)),
  ).toEqual([{ ...formerTransaction, ownerId: null }])
  expect(
    await db
      .select()
      .from(recurrences)
      .where(eq(recurrences.id, recurrence.id)),
  ).toEqual([{ ...recurrence, ownerId: null }])
  expect(
    await db.select().from(categories).where(eq(categories.id, category.id)),
  ).toEqual([{ ...category, ownerId: null }])
  expect(
    await db.select().from(invites).where(eq(invites.id, invite.id)),
  ).toEqual([{ ...invite, authorId: null }])
  expect(await readMetrics()).toEqual(before)

  const pending = await request(recipient.id, 'GET', '/pending-invites')
  expect(pending.json().invites).toEqual([
    expect.objectContaining({ id: invite.id, author: null }),
  ])
  expect(
    (await request(recipient.id, 'POST', `/invites/accept?code=${code}`))
      .statusCode,
  ).toBe(204)

  expect((await request(owner.id, 'DELETE', path)).statusCode).toBe(204)
  expect(
    await db.select().from(organizations).where(eq(organizations.id, org.id)),
  ).toEqual([])
  expect(
    await db.select().from(members).where(eq(members.orgId, org.id)),
  ).toEqual([])
  expect(
    await db.select().from(invites).where(eq(invites.orgId, org.id)),
  ).toEqual([])
  expect(
    await db.select().from(categories).where(eq(categories.orgId, org.id)),
  ).toEqual([])
  expect(
    await db.select().from(recurrences).where(eq(recurrences.orgId, org.id)),
  ).toEqual([])
  expect(
    await db.select().from(transactions).where(eq(transactions.orgId, org.id)),
  ).toEqual([])
})

it('paginates and authorizes preserved records within their organization', async () => {
  const { owner, author, org, path, category, recurrence, transaction } =
    await setup()
  const member = await makeUser({ email: 'member@example.com' })
  const billing = await makeUser({ email: 'billing@example.com' })
  await makeMember(member.id, org.id, 'member')
  await makeMember(billing.id, org.id, 'billing')
  const foreign = await makeOrganization(owner.id, { slug: 'other-org' })
  await makeCategory(owner.id, org.id, {
    name: 'Another food category',
    slug: 'food-other',
  })
  await makeRecurrence(owner.id, org.id, category.id)
  await makeTransaction(owner.id, org.id, { categoryId: category.id })
  expect((await request(author.id, 'DELETE', '/me')).statusCode).toBe(204)

  for (const item of [
    { name: 'categories', id: category.id, filter: 'name=Food' },
    {
      name: 'recurrences',
      id: recurrence.id,
      filter: `categorySlug=${category.slug}`,
    },
    {
      name: 'transactions',
      id: transaction.id,
      filter: `categorySlug=${category.slug}`,
    },
  ]) {
    const detail = await request(
      member.id,
      'GET',
      `${path}/${item.name}/${item.id}`,
    )
    expect(detail.statusCode).toBe(200)
    expect(Object.values(detail.json())[0]).toMatchObject({
      id: item.id,
      owner: null,
    })

    const pages = await Promise.all(
      [1, 2].map((page) =>
        request(
          member.id,
          'GET',
          `${path}/${item.name}?page=${page}&perPage=1&${item.filter}`,
        ),
      ),
    )
    for (const result of pages) {
      expect(result.statusCode).toBe(200)
      expect(result.json().meta).toMatchObject({ total: 2, totalPages: 2 })
    }
    expect(pages[0].json()[item.name]).toHaveLength(1)
    expect(pages[1].json()[item.name]).toEqual([
      expect.objectContaining({ id: item.id, owner: null }),
    ])
    expect(
      (await request(billing.id, 'GET', `${path}/${item.name}`)).statusCode,
    ).toBe(403)
    expect(
      (
        await request(
          owner.id,
          'GET',
          `/orgs/${foreign.slug}/${item.name}/${item.id}`,
        )
      ).statusCode,
    ).toBe(404)
    expect(
      (await request(member.id, 'DELETE', `${path}/${item.name}/${item.id}`))
        .statusCode,
    ).toBe(403)
  }

  expect(
    (
      await request(
        member.id,
        'PATCH',
        `${path}/transactions/${transaction.id}/status`,
        { status: 'pending' },
      )
    ).statusCode,
  ).toBe(403)
  expect(
    (
      await request(
        member.id,
        'PATCH',
        `${path}/recurrences/${recurrence.id}/status`,
        { status: 'paused' },
      )
    ).statusCode,
  ).toBe(403)
  expect(
    (
      await request(
        owner.id,
        'PATCH',
        `${path}/transactions/${transaction.id}/status`,
        { status: 'pending' },
      )
    ).statusCode,
  ).toBe(204)
  expect(
    (
      await request(
        owner.id,
        'PATCH',
        `${path}/recurrences/${recurrence.id}/status`,
        { status: 'paused' },
      )
    ).statusCode,
  ).toBe(204)
  expect(
    (
      await request(
        owner.id,
        'DELETE',
        `${path}/transactions/${transaction.id}`,
      )
    ).statusCode,
  ).toBe(204)
  expect(
    (await request(owner.id, 'DELETE', `${path}/recurrences/${recurrence.id}`))
      .statusCode,
  ).toBe(204)
  expect(
    (await request(owner.id, 'DELETE', `${path}/categories/${category.id}`))
      .statusCode,
  ).toBe(204)
})

function holdNextTransaction() {
  const written = Promise.withResolvers<number>()
  const release = Promise.withResolvers<void>()
  const transact = db.transaction.bind(db)
  vi.spyOn(db, 'transaction').mockImplementationOnce((run, config) =>
    transact(async (tx) => {
      const {
        rows: [session],
      } = await tx.execute<{ pid: number }>(sql`select pg_backend_pid() as pid`)
      const result = await run(tx)
      written.resolve(session.pid)
      await release.promise
      return result
    }, config),
  )
  return {
    written: (operation: Promise<unknown>) =>
      Promise.race([
        written.promise,
        operation.then(() => {
          throw new Error('Expected an open transaction')
        }),
      ]),
    release: release.resolve,
  }
}

async function waitForBlockedWriter(pid: number) {
  await expect
    .poll(async () => {
      const {
        rows: [activity],
      } = await db.execute<{ waiting: boolean }>(sql`
      select exists (
        select 1 from pg_stat_activity where ${pid} = any(pg_blocking_pids(pid))
      ) as waiting
    `)
      return activity.waiting
    })
    .toBe(true)
}

async function scheduleDue(id: string) {
  const due = new Date(Date.now() - 60_000)
  await db
    .update(recurrences)
    .set({ startDate: due, nextExecutionDate: due })
    .where(eq(recurrences.id, id))
  return due
}

it('keeps the job occurrence when account deletion waits for generation to commit', async () => {
  const { author, recurrence, category } = await setup()
  const due = await scheduleDue(recurrence.id)
  const held = holdNextTransaction()
  const generation = generateRecurrences()
  let removal: ReturnType<typeof request> | undefined
  try {
    const pid = await held.written(generation)
    removal = request(author.id, 'DELETE', '/me')
    await waitForBlockedWriter(pid)
  } finally {
    held.release()
    await Promise.allSettled([generation, removal])
  }

  expect(await generation).toBe(1)
  expect((await removal)?.statusCode).toBe(204)
  expect(await generateRecurrences()).toBe(0)
  expect(
    await db
      .select()
      .from(transactions)
      .where(
        and(
          eq(transactions.recurrenceId, recurrence.id),
          eq(transactions.transactionDate, due),
        ),
      ),
  ).toEqual([
    expect.objectContaining({
      ownerId: null,
      status: 'pending',
      categoryId: category.id,
    }),
  ])
})

it('retries a due occurrence after account deletion and rejects an overlapping write by the deleted account', async () => {
  const { author, recurrence, category, path } = await setup('admin')
  const due = await scheduleDue(recurrence.id)
  const held = holdNextTransaction()
  const removal = request(author.id, 'DELETE', '/me')
  let deletion: ReturnType<typeof request> | undefined
  try {
    const pid = await held.written(removal)
    deletion = request(
      author.id,
      'DELETE',
      `${path}/recurrences/${recurrence.id}`,
    )
    await waitForBlockedWriter(pid)
    expect(await generateRecurrences()).toBe(0)
  } finally {
    held.release()
    await Promise.allSettled([removal, deletion])
  }

  expect((await removal).statusCode).toBe(204)
  expect((await deletion)?.statusCode).toBe(403)
  expect((await deletion)?.json()).toEqual({
    message: 'You are not a member of this organization',
  })
  expect(await generateRecurrences()).toBe(1)
  expect(await generateRecurrences()).toBe(0)
  expect(
    await db
      .select()
      .from(transactions)
      .where(
        and(
          eq(transactions.recurrenceId, recurrence.id),
          eq(transactions.transactionDate, due),
        ),
      ),
  ).toEqual([
    expect.objectContaining({
      ownerId: null,
      status: 'pending',
      categoryId: category.id,
    }),
  ])
  const [stored] = await db
    .select()
    .from(recurrences)
    .where(eq(recurrences.id, recurrence.id))
  expect(stored.lastGeneratedAt).toEqual(due)
  expect(stored.nextExecutionDate.getTime()).toBeGreaterThan(due.getTime())
})

it('documents nullable author objects in each financial list and detail response', async () => {
  const response = await app.inject({ url: '/docs/openapi.json' })
  expect(response.statusCode).toBe(200)
  const { paths } = response.json()
  for (const [collection, singular] of [
    ['transactions', 'transaction'],
    ['recurrences', 'recurrence'],
    ['categories', 'category'],
  ]) {
    const itemParam = `${singular}Id`
    const base = `/orgs/{slug}/${collection}/`
    const list =
      paths[base].get.responses['200'].content['application/json'].schema
    const detail =
      paths[`${base}{${itemParam}}/`].get.responses['200'].content[
        'application/json'
      ].schema
    for (const owner of [
      list.properties[collection].items.properties.owner,
      detail.properties[singular].properties.owner,
    ]) {
      expect(owner).toMatchObject({ nullable: true, type: 'object' })
    }
  }
})
