import { and, eq, sql } from 'drizzle-orm'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
import { createTestApp } from '../../helpers/app.ts'
import { cleanDatabase } from '../../helpers/db.ts'
import {
  makeInvite,
  makeOrganization,
  makeUser,
} from '../../helpers/factories.ts'

const { invites, members } = schema
type TestTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0]
type RequestInvite = () => Promise<{ statusCode: number; body: string }>

let app: Awaited<ReturnType<typeof createTestApp>>

beforeEach(async () => {
  app = await createTestApp()
  await cleanDatabase()
})

afterEach(async () => {
  await app.close()
})

async function setup() {
  const owner = await makeUser()
  const org = await makeOrganization(owner.id)
  const recipient = await makeUser({ email: 'recipient@example.com' })
  const { invite, code } = await makeInvite(org.id, owner.id, recipient.email)
  const recipientToken = app.jwt.sign({ sub: recipient.id })
  const ownerToken = app.jwt.sign({ sub: owner.id })

  const requests = {
    accept: () =>
      app.inject({
        method: 'POST',
        url: '/invites/accept',
        query: { code },
        headers: { authorization: `Bearer ${recipientToken}` },
      }),
    reject: () =>
      app.inject({
        method: 'POST',
        url: '/invites/reject',
        query: { code },
        headers: { authorization: `Bearer ${recipientToken}` },
      }),
    revoke: () =>
      app.inject({
        method: 'DELETE',
        url: `/orgs/${org.slug}/invites/${invite.id}`,
        headers: { authorization: `Bearer ${ownerToken}` },
      }),
  }

  return { invite, org, recipient, requests }
}

async function queueInviteRequests(
  inviteId: string,
  requests: RequestInvite[],
  beforeRelease?: (tx: TestTransaction) => Promise<unknown>,
) {
  const pending: ReturnType<RequestInvite>[] = []

  try {
    await db.transaction(async (tx) => {
      await tx
        .select({ id: invites.id })
        .from(invites)
        .where(eq(invites.id, inviteId))
        .for('update')

      for (const request of requests) {
        pending.push(request())
        await expect
          .poll(
            async () => {
              const {
                rows: [activity],
              } = await db.execute<{ waiting: number }>(sql`
            select count(*)::int as waiting
            from pg_stat_activity
            where datname = current_database()
              and wait_event_type = 'Lock'
              and query like '%"invites"%'
          `)
              return activity.waiting
            },
            { timeout: 2_000 },
          )
          .toBe(pending.length)
      }

      await beforeRelease?.(tx)
    })
    return await Promise.all(pending)
  } finally {
    await Promise.allSettled(pending)
  }
}

it.each([
  {
    first: 'accept',
    second: 'reject',
    statuses: [204, 400],
    finalStatus: 'accepted',
  },
  {
    first: 'reject',
    second: 'accept',
    statuses: [204, 400],
    finalStatus: 'rejected',
  },
  {
    first: 'revoke',
    second: 'reject',
    statuses: [204, 400],
    finalStatus: undefined,
  },
  {
    first: 'reject',
    second: 'revoke',
    statuses: [204, 204],
    finalStatus: undefined,
  },
] as const)('preserves invite and membership consistency when $first precedes $second', async ({
  first,
  second,
  statuses,
  finalStatus,
}) => {
  const { invite, org, recipient, requests } = await setup()
  const responses = await queueInviteRequests(invite.id, [
    requests[first],
    requests[second],
  ])

  expect(responses.map(({ statusCode }) => statusCode)).toEqual(statuses)
  if (statuses[1] === 400) {
    expect(JSON.parse(responses[1].body)).toEqual({
      message: 'Invalid or expired invite',
    })
  }

  expect(
    await db.select().from(invites).where(eq(invites.id, invite.id)),
  ).toEqual(finalStatus ? [{ ...invite, status: finalStatus }] : [])
  expect(
    await db
      .select({ role: members.role })
      .from(members)
      .where(and(eq(members.orgId, org.id), eq(members.userId, recipient.id))),
  ).toEqual(finalStatus === 'accepted' ? [{ role: invite.role }] : [])
})

it('checks expiration after waiting for the invite row', async () => {
  const { invite, requests } = await setup()
  const expiresAt = new Date(Date.now() - 60_000)

  const [response] = await queueInviteRequests(
    invite.id,
    [requests.reject],
    (tx) =>
      tx.update(invites).set({ expiresAt }).where(eq(invites.id, invite.id)),
  )

  expect(response.statusCode).toBe(400)
  expect(JSON.parse(response.body)).toEqual({
    message: 'Invalid or expired invite',
  })
  expect(
    await db.select().from(invites).where(eq(invites.id, invite.id)),
  ).toEqual([{ ...invite, expiresAt, status: 'pending' }])
})
