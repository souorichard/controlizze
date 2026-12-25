import { eq } from 'drizzle-orm'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
import { generateRecurrences } from '../../../services/recurrences/generate-recurrences.ts'
import { createTestApp } from '../../helpers/app.ts'
import { authenticate } from '../../helpers/auth.ts'
import { cleanDatabase } from '../../helpers/db.ts'
import {
  makeCategory,
  makeMember,
  makeOrganization,
  makeRecurrence,
  makeTransaction,
  makeUser,
} from '../../helpers/factories.ts'

let app: Awaited<ReturnType<typeof createTestApp>>

const january = new Date('2026-01-31T15:00:00.000Z')
const february = new Date('2026-02-28T15:00:00.000Z')
const march = new Date('2026-03-31T15:00:00.000Z')

beforeEach(async () => {
  await cleanDatabase()
  app = await createTestApp()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-03-01T15:00:00.000Z'))
})

afterEach(async () => {
  vi.useRealTimers()
  await app.close()
})

function changeStatus(
  slug: string,
  id: string,
  payload: object,
  token?: string,
) {
  return app.inject({
    method: 'PATCH',
    url: `/orgs/${slug}/recurrences/${id}/status`,
    headers: token ? { authorization: `Bearer ${token}` } : {},
    payload,
  })
}

async function readRecurrence(id: string) {
  const [recurrence] = await db
    .select()
    .from(schema.recurrences)
    .where(eq(schema.recurrences.id, id))
  return recurrence
}

async function setupOrganization() {
  const user = await makeUser()
  const org = await makeOrganization(user.id)
  const category = await makeCategory(user.id, org.id)
  const token = await authenticate(app)
  return { user, org, category, token }
}

it('pauses, cancels and resumes a legacy recurrence while retaining its data and history', async () => {
  const { user, org, category, token } = await setupOrganization()
  const recurrence = await makeRecurrence(user.id, org.id, category.id, {
    title: '  ',
    description: 'Legacy amount',
    amount: -375,
    categoryId: null,
    startDate: january,
    endDate: march,
    nextExecutionDate: february,
    lastGeneratedAt: january,
  })
  const history = await makeTransaction(user.id, org.id, {
    recurrenceId: recurrence.id,
    transactionDate: january,
    status: 'paid',
  })

  for (const status of ['paused', 'canceled'] as const) {
    const response = await changeStatus(
      org.slug,
      recurrence.id,
      { status },
      token,
    )
    expect(response.statusCode).toBe(204)
    expect(response.body).toBe('')
    expect(await readRecurrence(recurrence.id)).toEqual({
      ...recurrence,
      status,
    })
    await expect(generateRecurrences()).resolves.toBe(0)
  }

  const resumed = await changeStatus(
    org.slug,
    recurrence.id,
    { status: 'active' },
    token,
  )
  expect(resumed.statusCode).toBe(204)
  expect(await readRecurrence(recurrence.id)).toEqual({
    ...recurrence,
    nextExecutionDate: march,
  })
  expect(await db.select().from(schema.transactions)).toEqual([history])

  vi.setSystemTime(march)
  await expect(generateRecurrences()).resolves.toBe(1)
  const entries = await db.select().from(schema.transactions)
  expect(entries).toHaveLength(2)
  expect(entries).toContainEqual(history)
  expect(entries).toContainEqual(
    expect.objectContaining({
      recurrenceId: recurrence.id,
      status: 'pending',
      amount: recurrence.amount,
      title: recurrence.title,
      categoryId: null,
      transactionDate: march,
    }),
  )
})

it.each([
  {
    changes: { interval: 0 },
    message: 'Recurrence interval must be a positive integer',
  },
  {
    changes: { endDate: january },
    message: 'The end date must be after the start date',
  },
])('preserves a legacy schedule that fails reactivation: $message', async ({
  changes,
  message,
}) => {
  const { user, org, category, token } = await setupOrganization()
  const recurrence = await makeRecurrence(user.id, org.id, category.id, {
    startDate: january,
    nextExecutionDate: february,
    ...changes,
  })
  const paused = await changeStatus(
    org.slug,
    recurrence.id,
    { status: 'paused' },
    token,
  )
  expect(paused.statusCode).toBe(204)
  const response = await changeStatus(
    org.slug,
    recurrence.id,
    { status: 'active' },
    token,
  )

  expect(response.statusCode).toBe(400)
  expect(response.json()).toEqual({ message })
  expect(await readRecurrence(recurrence.id)).toEqual({
    ...recurrence,
    status: 'paused',
  })
  expect(await db.select().from(schema.transactions)).toEqual([])
})

it('keeps the cursor on an active no-op and resumes strictly after the last occurrence', async () => {
  const { user, org, category, token } = await setupOrganization()
  const recurrence = await makeRecurrence(user.id, org.id, category.id, {
    startDate: january,
    nextExecutionDate: february,
    lastGeneratedAt: march,
  })

  const sameStatus = await changeStatus(
    org.slug,
    recurrence.id,
    { status: 'active' },
    token,
  )
  expect(sameStatus.statusCode).toBe(204)
  expect(await readRecurrence(recurrence.id)).toEqual(recurrence)

  await changeStatus(org.slug, recurrence.id, { status: 'paused' }, token)
  const resumed = await changeStatus(
    org.slug,
    recurrence.id,
    { status: 'active' },
    token,
  )
  expect(resumed.statusCode).toBe(204)
  expect(await readRecurrence(recurrence.id)).toEqual({
    ...recurrence,
    nextExecutionDate: new Date('2026-04-30T15:00:00.000Z'),
  })
  expect(await db.select().from(schema.transactions)).toEqual([])
})

it('distinguishes missing authentication, forbidden access and a foreign recurrence', async () => {
  const { user, org, category, token } = await setupOrganization()
  const member = await makeUser({ email: 'member@example.test' })
  await makeMember(member.id, org.id)
  const memberToken = await authenticate(app, member.email)
  const admin = await makeUser({ email: 'admin@example.test' })
  await makeMember(admin.id, org.id, 'admin')
  const adminToken = await authenticate(app, admin.email)
  const recurrence = await makeRecurrence(user.id, org.id, category.id)
  const ownRecurrence = await makeRecurrence(member.id, org.id, category.id)
  const transaction = await makeTransaction(member.id, org.id, {
    recurrenceId: ownRecurrence.id,
  })
  const otherOrg = await makeOrganization(member.id, { slug: 'other-org' })
  const otherCategory = await makeCategory(member.id, otherOrg.id)
  const foreign = await makeRecurrence(member.id, otherOrg.id, otherCategory.id)

  const payload = { status: 'paused' }
  for (const [slug, id, accessToken, status] of [
    [org.slug, recurrence.id, undefined, 401],
    [org.slug, recurrence.id, 'invalid-token', 401],
    [org.slug, recurrence.id, memberToken, 403],
    [otherOrg.slug, foreign.id, token, 403],
    [org.slug, foreign.id, token, 404],
  ] as const) {
    const response = await changeStatus(slug, id, payload, accessToken)
    expect(response.statusCode).toBe(status)
  }
  expect(await readRecurrence(recurrence.id)).toEqual(recurrence)
  expect(await readRecurrence(foreign.id)).toEqual(foreign)

  const ownResponse = await changeStatus(
    org.slug,
    ownRecurrence.id,
    payload,
    memberToken,
  )
  expect(ownResponse.statusCode).toBe(403)
  expect(ownResponse.json()).toEqual({
    message: 'You do not have permission to update this recurrence',
  })
  expect(await readRecurrence(ownRecurrence.id)).toEqual(ownRecurrence)
  expect(await db.select().from(schema.transactions)).toEqual([transaction])

  const adminResponse = await changeStatus(
    org.slug,
    recurrence.id,
    payload,
    adminToken,
  )
  expect(adminResponse.statusCode).toBe(204)
  expect(await readRecurrence(recurrence.id)).toEqual({
    ...recurrence,
    status: 'paused',
  })
})

it('rejects invalid status and fields outside the PATCH contract', async () => {
  const { user, org, category, token } = await setupOrganization()
  const recurrence = await makeRecurrence(user.id, org.id, category.id)

  for (const payload of [
    {},
    { status: 'ended' },
    { status: 'paused', title: 'Other name' },
  ]) {
    const response = await changeStatus(org.slug, recurrence.id, payload, token)
    expect(response.statusCode).toBe(400)
  }
  expect(await readRecurrence(recurrence.id)).toEqual(recurrence)
})

it('keeps the job from generating a due occurrence while a pause holds the row lock', async () => {
  const { user, org, category, token } = await setupOrganization()
  const recurrence = await makeRecurrence(user.id, org.id, category.id, {
    startDate: january,
    nextExecutionDate: february,
  })
  const writing = Promise.withResolvers<void>()
  const commit = Promise.withResolvers<void>()
  const transact = db.transaction.bind(db)
  const transaction = vi
    .spyOn(db, 'transaction')
    .mockImplementationOnce((run, config) =>
      transact(async (tx) => {
        const result = await run(tx)
        writing.resolve()
        await commit.promise
        return result
      }, config),
    )
  const response = changeStatus(
    org.slug,
    recurrence.id,
    { status: 'paused' },
    token,
  )

  try {
    await Promise.race([
      writing.promise,
      response.then(({ statusCode }) => {
        throw new Error(
          `PATCH completed before reaching its lock: ${statusCode}`,
        )
      }),
    ])
    await expect(generateRecurrences()).resolves.toBe(0)
    expect(await db.select().from(schema.transactions)).toEqual([])
  } finally {
    commit.resolve()
    try {
      expect((await response).statusCode).toBe(204)
    } finally {
      transaction.mockRestore()
    }
  }

  await expect(generateRecurrences()).resolves.toBe(0)
  expect(await readRecurrence(recurrence.id)).toEqual({
    ...recurrence,
    status: 'paused',
  })
})
