import type { Role } from '@controlizze/rbac'
import { eq, sql } from 'drizzle-orm'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
import { createTestApp } from '../../helpers/app.ts'
import { cleanDatabase } from '../../helpers/db.ts'
import {
  makeCategory,
  makeMember,
  makeOrganization,
  makeUser,
} from '../../helpers/factories.ts'

const writes = [
  { action: 'create', method: 'POST', successStatus: 201 },
  { action: 'update', method: 'PUT', successStatus: 204 },
  { action: 'delete', method: 'DELETE', successStatus: 204 },
] as const

type CategoryWrite = (typeof writes)[number]

const categoryInput = { name: 'Travel', color: '#0000ff' }
const storedInput = { ...categoryInput, slug: 'travel' }

let app: Awaited<ReturnType<typeof createTestApp>>

beforeEach(async () => {
  await cleanDatabase()
  app = await createTestApp()
})

afterEach(async () => {
  vi.restoreAllMocks()
  await app.close()
})

async function setup(role: Role = 'admin') {
  const owner = await makeUser()
  const actor = await makeUser({ email: 'actor@example.com' })
  const org = await makeOrganization(owner.id)
  const membership = await makeMember(actor.id, org.id, role)
  const category = await makeCategory(owner.id, org.id)

  return { owner, actor, org, membership, category }
}

function writeCategory(
  { method }: CategoryWrite,
  org: { slug: string },
  category: { id: string },
  userId: string,
) {
  const categoryList = `/orgs/${org.slug}/categories`
  return app.inject({
    method,
    url: method === 'POST' ? categoryList : `${categoryList}/${category.id}`,
    headers: { authorization: `Bearer ${app.jwt.sign({ sub: userId })}` },
    payload: method === 'DELETE' ? undefined : categoryInput,
  })
}

function changeMembership(
  { owner, org, membership }: Awaited<ReturnType<typeof setup>>,
  role: 'member' | 'billing' | null,
) {
  return app.inject({
    method: role ? 'PUT' : 'DELETE',
    url: `/orgs/${org.slug}/members/${membership.id}`,
    headers: { authorization: `Bearer ${app.jwt.sign({ sub: owner.id })}` },
    payload: role ? { role } : undefined,
  })
}

function listCategories(organizationId: string) {
  return db.query.categories.findMany({
    where: eq(schema.categories.orgId, organizationId),
  })
}

function expectForbidden(
  response: Awaited<ReturnType<typeof writeCategory>>,
  action: CategoryWrite['action'],
) {
  expect(response.statusCode).toBe(403)
  expect(response.json()).toEqual({
    message: `You do not have permission to ${action} categories in this organization`,
  })
}

async function runInLockOrder(
  startFirst: () => ReturnType<typeof writeCategory>,
  startSecond: () => ReturnType<typeof writeCategory>,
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
  let second: ReturnType<typeof writeCategory> | undefined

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

describe.each(writes)('$action category', (write) => {
  it.each([
    'member',
    'billing',
  ] as const)('rejects %s before opening a transaction', async (role) => {
    const { actor, org, category } = await setup(role)
    const transact = vi.spyOn(db, 'transaction')

    expectForbidden(
      await writeCategory(write, org, category, actor.id),
      write.action,
    )
    expect(transact).not.toHaveBeenCalled()
    expect(await listCategories(org.id)).toEqual([category])
  })

  it.each([
    'member',
    'billing',
  ] as const)('rejects a queued write after the admin becomes %s', async (role) => {
    const context = await setup()
    const { actor, org, category } = context
    const [membership, categoryWrite] = await runInLockOrder(
      () => changeMembership(context, role),
      () => writeCategory(write, org, category, actor.id),
    )

    expect(membership.statusCode).toBe(204)
    expectForbidden(categoryWrite, write.action)
    expect(await listCategories(org.id)).toEqual([category])
  })

  it('rejects a queued write after the membership is removed', async () => {
    const context = await setup()
    const { actor, org, category } = context
    const [membership, categoryWrite] = await runInLockOrder(
      () => changeMembership(context, null),
      () => writeCategory(write, org, category, actor.id),
    )

    expect(membership.statusCode).toBe(204)
    expect(categoryWrite.statusCode).toBe(403)
    expect(categoryWrite.json()).toEqual({
      message: 'You are not a member of this organization',
    })
    expect(await listCategories(org.id)).toEqual([category])
  })

  it('commits the admin write when it acquires the organization lock first', async () => {
    const context = await setup()
    const { actor, org, category } = context
    const [categoryWrite, membership] = await runInLockOrder(
      () => writeCategory(write, org, category, actor.id),
      () => changeMembership(context, 'billing'),
    )

    expect(categoryWrite.statusCode).toBe(write.successStatus)
    expect(membership.statusCode).toBe(204)
    const stored = await listCategories(org.id)

    if (write.method === 'POST') {
      expect(stored).toHaveLength(2)
      expect(stored).toContainEqual(category)
      expect(stored).toContainEqual(
        expect.objectContaining({
          id: categoryWrite.json().categoryId,
          ownerId: actor.id,
          ...storedInput,
        }),
      )
    } else if (write.method === 'PUT') {
      expect(stored).toEqual([{ ...category, ...storedInput }])
    } else {
      expect(stored).toEqual([])
    }
  })
})

it('uses the role in the requested organization and scopes category IDs to it', async () => {
  const { owner, actor, org, category } = await setup()
  const otherOrg = await makeOrganization(owner.id, { slug: 'other-org' })
  await makeMember(actor.id, otherOrg.id, 'member')
  const foreignCategory = await makeCategory(owner.id, otherOrg.id)

  for (const write of writes) {
    expectForbidden(
      await writeCategory(write, otherOrg, foreignCategory, actor.id),
      write.action,
    )
  }

  const [, update, remove] = writes
  const updateResponse = await writeCategory(
    update,
    org,
    foreignCategory,
    actor.id,
  )
  expect(updateResponse.statusCode).toBe(404)
  expect(updateResponse.json()).toEqual({ message: 'Category not found' })

  const deleteResponse = await writeCategory(
    remove,
    org,
    foreignCategory,
    actor.id,
  )
  expect(deleteResponse.statusCode).toBe(204)
  expect(deleteResponse.body).toBe('')

  expect(await listCategories(org.id)).toEqual([category])
  expect(await listCategories(otherOrg.id)).toEqual([foreignCategory])

  for (let attempt = 0; attempt < 2; attempt++) {
    const response = await writeCategory(remove, org, category, actor.id)
    expect(response.statusCode).toBe(204)
    expect(response.body).toBe('')
  }
  expect(await listCategories(org.id)).toEqual([])
  expect(await listCategories(otherOrg.id)).toEqual([foreignCategory])
})
