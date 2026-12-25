// src/__tests__/integration/recurrences/create-recurrence.test.ts
import dayjs from 'dayjs'
import supertest from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
import { createTestApp } from '../../helpers/app.ts'
import { authenticate } from '../../helpers/auth.ts'
import { cleanDatabase } from '../../helpers/db.ts'
import {
  makeCategory,
  makeMember,
  makeOrganization,
  makeUser,
} from '../../helpers/factories.ts'

describe('POST /orgs/:slug/recurrences', () => {
  let app: Awaited<ReturnType<typeof createTestApp>>

  beforeEach(async () => {
    app = await createTestApp()
    await cleanDatabase()
  })

  afterEach(async () => {
    await app.close()
  })

  it('should be able to create a recurrence', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)
    const category = await makeCategory(user.id, org.id, {
      name: 'Salary',
    })

    const token = await authenticate(app)

    const response = await supertest(app.server)
      .post(`/orgs/${org.slug}/recurrences`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Monthly Salary',
        type: 'income',
        categoryId: category.id,
        amount: 5000,
        status: 'active',
        frequency: 'monthly',
        interval: 1,
        startDate: dayjs().subtract(1, 'month').toISOString(),
      })

    expect(response.status).toBe(201)
    expect(response.body).toHaveProperty('recurrenceId')
  })

  it.each([
    'paused',
    'canceled',
  ] as const)('leaves a past first occurrence pending for scheduling when created as %s', async (status) => {
    vi.stubEnv('TZ', 'UTC')
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-07-15T15:00:00.000Z'))

    try {
      const user = await makeUser()
      const org = await makeOrganization(user.id)
      const category = await makeCategory(user.id, org.id)
      const token = await authenticate(app)
      const startDate = new Date('2026-07-14T15:00:00.000Z')

      const response = await supertest(app.server)
        .post(`/orgs/${org.slug}/recurrences`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          title: 'Overdue bill',
          categoryId: category.id,
          amount: 25,
          status,
          frequency: 'daily',
          interval: 1,
          startDate: startDate.toISOString(),
        })

      expect(response.status).toBe(201)
      const { recurrenceId } = response.body
      expect(await db.select().from(schema.recurrences)).toMatchObject([
        {
          id: recurrenceId,
          status,
          lastGeneratedAt: null,
          nextExecutionDate: startDate,
        },
      ])
      expect(await db.select().from(schema.transactions)).toEqual([])
    } finally {
      vi.useRealTimers()
      vi.unstubAllEnvs()
    }
  })

  it.each([
    ['2026-07-15T15:00:00.000Z', '2026-07-16T15:00:00.000Z', true],
    ['2026-07-15T15:00:00.001Z', '2026-07-15T15:00:00.001Z', false],
  ] as const)('starts an active recurrence dated %s at the correct occurrence', async (start, next, due) => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-07-15T15:00:00.000Z'))

    try {
      const user = await makeUser()
      const org = await makeOrganization(user.id)
      const category = await makeCategory(user.id, org.id)
      const token = await authenticate(app)
      const response = await supertest(app.server)
        .post(`/orgs/${org.slug}/recurrences`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          title: 'Scheduled bill',
          categoryId: category.id,
          amount: 25,
          status: 'active',
          frequency: 'daily',
          interval: 1,
          startDate: start,
        })

      expect(response.status).toBe(201)
      const { recurrenceId } = response.body
      expect(await db.select().from(schema.recurrences)).toMatchObject([
        {
          id: recurrenceId,
          lastGeneratedAt: due ? new Date(start) : null,
          nextExecutionDate: new Date(next),
        },
      ])
      expect(await db.select().from(schema.transactions)).toMatchObject(
        due
          ? [
              {
                recurrenceId,
                orgId: org.id,
                status: 'pending',
                transactionDate: new Date(start),
                amount: 2500,
              },
            ]
          : [],
      )
    } finally {
      vi.useRealTimers()
    }
  })

  it.each([
    'UTC',
    'Pacific/Auckland',
  ])('interprets ISO inputs without an offset in São Paulo when TZ=%s', async (timezone) => {
    vi.stubEnv('TZ', timezone)
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-07-15T14:00:00.000Z'))

    try {
      const user = await makeUser()
      const org = await makeOrganization(user.id)
      const category = await makeCategory(user.id, org.id)
      const token = await authenticate(app)
      const response = await supertest(app.server)
        .post(`/orgs/${org.slug}/recurrences`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          title: 'Scheduled bill',
          categoryId: category.id,
          amount: 25,
          frequency: 'daily',
          interval: 1,
          startDate: '2026-07-15T12:00:00',
          endDate: '2026-07-17',
        })

      expect(response.status).toBe(201)
      const startDate = new Date('2026-07-15T15:00:00.000Z')
      expect(await db.select().from(schema.recurrences)).toMatchObject([
        {
          id: response.body.recurrenceId,
          startDate,
          nextExecutionDate: startDate,
          endDate: new Date('2026-07-17T03:00:00.000Z'),
        },
      ])
      expect(await db.select().from(schema.transactions)).toEqual([])
    } finally {
      vi.useRealTimers()
      vi.unstubAllEnvs()
    }
  })

  it.each([
    0, -1, 1.5, 2_147_483_648,
  ])('rejects invalid interval %s on creation', async (interval) => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)
    const category = await makeCategory(user.id, org.id)
    const token = await authenticate(app)

    const response = await supertest(app.server)
      .post(`/orgs/${org.slug}/recurrences`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Scheduled bill',
        categoryId: category.id,
        amount: 25,
        interval,
        startDate: '2026-07-15T15:00:00.000Z',
      })

    expect(response.status).toBe(400)
    expect(response.body).toEqual({
      statusCode: 400,
      message: 'Validation error',
      errors: [{ path: ['interval'], message: expect.any(String) }],
    })
    expect(await db.select().from(schema.recurrences)).toEqual([])
    expect(await db.select().from(schema.transactions)).toEqual([])
  })

  it('should not be able to create a recurrence with endDate before startDate', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)
    const category = await makeCategory(user.id, org.id, {
      name: 'Salary',
    })

    const token = await authenticate(app)

    const response = await supertest(app.server)
      .post(`/orgs/${org.slug}/recurrences`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Monthly Salary',
        type: 'income',
        categoryId: category.id,
        amount: 5000,
        status: 'active',
        frequency: 'monthly',
        interval: 1,
        startDate: dayjs().toISOString(),
        endDate: dayjs().subtract(1, 'month').toISOString(),
      })

    expect(response.status).toBe(400)
  })

  it('rejects a member without creating a recurrence or its first occurrence', async () => {
    const owner = await makeUser()
    const org = await makeOrganization(owner.id)
    const category = await makeCategory(owner.id, org.id, {
      name: 'Salary',
    })

    const member = await makeUser({ email: 'member@example.com' })
    await makeMember(member.id, org.id, 'member')

    const token = await authenticate(app, 'member@example.com')

    const response = await supertest(app.server)
      .post(`/orgs/${org.slug}/recurrences`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Monthly Salary',
        type: 'income',
        categoryId: category.id,
        amount: 5000,
        status: 'active',
        frequency: 'monthly',
        interval: 1,
        startDate: dayjs().subtract(1, 'month').toISOString(),
      })

    expect(response.status).toBe(403)
    expect(response.body).toEqual({
      message: 'You do not have permission to create recurrences',
    })
    expect(await db.select().from(schema.recurrences)).toEqual([])
    expect(await db.select().from(schema.transactions)).toEqual([])
  })

  it('should not be able to create a recurrence without authentication', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)

    const response = await supertest(app.server)
      .post(`/orgs/${org.slug}/recurrences`)
      .send({
        title: 'Monthly Salary',
        type: 'income',
        categoryId: '00000000-0000-0000-0000-000000000000',
        amount: 5000,
        status: 'active',
        frequency: 'monthly',
        interval: 1,
        startDate: dayjs().toISOString(),
      })

    expect(response.status).toBe(401)
  })
})
