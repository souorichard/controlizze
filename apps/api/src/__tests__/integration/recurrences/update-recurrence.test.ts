// src/__tests__/integration/recurrences/update-recurrence.test.ts
import supertest from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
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

describe('PUT /orgs/:slug/recurrences/:recurrenceId', () => {
  let app: Awaited<ReturnType<typeof createTestApp>>

  beforeEach(async () => {
    app = await createTestApp()
    await cleanDatabase()
  })

  afterEach(async () => {
    await app.close()
  })

  it('updates the existing recurrence without creating transactions as OWNER', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)
    const category = await makeCategory(user.id, org.id)
    const recurrence = await makeRecurrence(user.id, org.id, category.id, {
      endDate: new Date('2100-08-01T12:00:00Z'),
    })

    const token = await authenticate(app)

    const response = await supertest(app.server)
      .put(`/orgs/${org.slug}/recurrences/${recurrence.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Updated Salary',
        type: 'income',
        categoryId: category.id,
        amount: 6000,
        status: 'active',
        frequency: 'monthly',
        interval: 1,
        startDate: new Date().toISOString(),
      })

    expect(response.status).toBe(204)
    expect(await db.select().from(schema.recurrences)).toEqual([
      expect.objectContaining({
        id: recurrence.id,
        title: 'Updated Salary',
        endDate: null,
      }),
    ])
    expect(await db.select().from(schema.transactions)).toEqual([])
  })

  it('recalculates the next execution when the schedule changes', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-07-15T15:00:00.000Z'))

    try {
      const user = await makeUser()
      const org = await makeOrganization(user.id)
      const category = await makeCategory(user.id, org.id)
      const nextExecutionDate = new Date('2026-07-10T15:00:00.000Z')
      const recurrence = await makeRecurrence(user.id, org.id, category.id, {
        startDate: new Date('2026-06-10T15:00:00.000Z'),
        nextExecutionDate,
      })
      const token = await authenticate(app)
      const startDate = new Date('2026-08-01T15:00:00.000Z')

      const response = await supertest(app.server)
        .put(`/orgs/${org.slug}/recurrences/${recurrence.id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          title: recurrence.title,
          type: 'income',
          categoryId: category.id,
          amount: 5000,
          status: 'active',
          frequency: 'weekly',
          interval: 2,
          startDate: startDate.toISOString(),
        })

      expect(response.status).toBe(204)
      expect(await db.select().from(schema.recurrences)).toMatchObject([
        {
          id: recurrence.id,
          frequency: 'weekly',
          interval: 2,
          startDate,
          nextExecutionDate: startDate,
        },
      ])
    } finally {
      vi.useRealTimers()
    }
  })

  it('keeps a paused backlog suspended and resumes at the next anchored occurrence', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-07-15T16:00:00.000Z'))

    try {
      const user = await makeUser()
      const org = await makeOrganization(user.id)
      const category = await makeCategory(user.id, org.id)
      const startDate = new Date('2026-07-01T15:00:00.000Z')
      const lastGeneratedAt = new Date('2026-07-14T15:00:00.000Z')
      const recurrence = await makeRecurrence(user.id, org.id, category.id, {
        startDate,
        frequency: 'daily',
        lastGeneratedAt,
        nextExecutionDate: new Date('2026-07-15T15:00:00.000Z'),
      })
      const existing = await makeTransaction(user.id, org.id, {
        recurrenceId: recurrence.id,
        transactionDate: lastGeneratedAt,
        status: 'paid',
      })
      const token = await authenticate(app)
      const request = (status: 'active' | 'paused') =>
        supertest(app.server)
          .put(`/orgs/${org.slug}/recurrences/${recurrence.id}`)
          .set('Authorization', `Bearer ${token}`)
          .send({
            title: recurrence.title,
            type: 'income',
            categoryId: category.id,
            amount: 5000,
            status,
            frequency: 'daily',
            interval: 1,
            startDate: startDate.toISOString(),
          })

      expect((await request('paused')).status).toBe(204)
      vi.setSystemTime(new Date('2026-07-20T16:00:00.000Z'))
      await expect(generateRecurrences()).resolves.toBe(0)
      expect((await request('active')).status).toBe(204)
      const resumedAt = new Date('2026-07-21T15:00:00.000Z')
      expect(await db.select().from(schema.recurrences)).toMatchObject([
        {
          id: recurrence.id,
          status: 'active',
          lastGeneratedAt,
          nextExecutionDate: resumedAt,
        },
      ])
      await expect(generateRecurrences()).resolves.toBe(0)
      expect(await db.select().from(schema.transactions)).toEqual([existing])

      vi.setSystemTime(resumedAt)
      await expect(generateRecurrences()).resolves.toBe(1)
      const entries = await db.select().from(schema.transactions)
      expect(entries).toHaveLength(2)
      expect(entries).toContainEqual(existing)
      expect(entries).toContainEqual(
        expect.objectContaining({
          recurrenceId: recurrence.id,
          transactionDate: resumedAt,
          status: 'pending',
        }),
      )
    } finally {
      vi.useRealTimers()
    }
  })

  it('preserves the overdue cursor when only recurring transaction details change', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-07-15T15:00:00.000Z'))

    try {
      const user = await makeUser()
      const org = await makeOrganization(user.id)
      const category = await makeCategory(user.id, org.id)
      const startDate = new Date('2026-07-01T15:00:00.000Z')
      const nextExecutionDate = new Date('2026-07-10T15:00:00.000Z')
      const recurrence = await makeRecurrence(user.id, org.id, category.id, {
        startDate,
        nextExecutionDate,
        frequency: 'daily',
      })
      const token = await authenticate(app)
      const response = await supertest(app.server)
        .put(`/orgs/${org.slug}/recurrences/${recurrence.id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          title: 'Renamed recurrence',
          type: 'income',
          categoryId: category.id,
          amount: 5000,
          status: 'active',
          frequency: 'daily',
          interval: 1,
          startDate: startDate.toISOString(),
        })

      expect(response.status).toBe(204)
      expect(await db.select().from(schema.recurrences)).toMatchObject([
        { id: recurrence.id, title: 'Renamed recurrence', nextExecutionDate },
      ])
    } finally {
      vi.useRealTimers()
    }
  })

  it.each([
    0, -1, 1.5,
  ])('rejects invalid interval %s on update', async (interval) => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)
    const category = await makeCategory(user.id, org.id)
    const recurrence = await makeRecurrence(user.id, org.id, category.id)
    const token = await authenticate(app)
    const response = await supertest(app.server)
      .put(`/orgs/${org.slug}/recurrences/${recurrence.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: recurrence.title,
        type: 'income',
        categoryId: category.id,
        amount: 5000,
        status: 'active',
        frequency: 'monthly',
        interval,
        startDate: recurrence.startDate.toISOString(),
      })

    expect(response.status).toBe(400)
    expect(response.body).toEqual({
      statusCode: 400,
      message: 'Validation error',
      errors: [{ path: ['interval'], message: expect.any(String) }],
    })
    expect(await db.select().from(schema.recurrences)).toMatchObject([
      {
        id: recurrence.id,
        interval: recurrence.interval,
        nextExecutionDate: recurrence.nextExecutionDate,
      },
    ])
  })

  it('rejects a member editing their own recurrence and preserves its history', async () => {
    const owner = await makeUser()
    const org = await makeOrganization(owner.id)
    const category = await makeCategory(owner.id, org.id)

    const member = await makeUser({ email: 'member@example.com' })
    await makeMember(member.id, org.id, 'member')

    const recurrence = await makeRecurrence(member.id, org.id, category.id)
    const transaction = await makeTransaction(member.id, org.id, {
      recurrenceId: recurrence.id,
    })

    const token = await authenticate(app, 'member@example.com')

    const response = await supertest(app.server)
      .put(`/orgs/${org.slug}/recurrences/${recurrence.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Updated Salary',
        type: 'income',
        categoryId: category.id,
        amount: 6000,
        status: 'active',
        frequency: 'monthly',
        interval: 1,
        startDate: new Date().toISOString(),
      })

    expect(response.status).toBe(403)
    expect(response.body).toEqual({
      message: 'You do not have permission to update this recurrence',
    })
    expect(await db.select().from(schema.recurrences)).toEqual([recurrence])
    expect(await db.select().from(schema.transactions)).toEqual([transaction])
  })

  it.each([
    true,
    false,
  ])('forbids updating another member recurrence (valid category: %s)', async (validCategory) => {
    const owner = await makeUser()
    const org = await makeOrganization(owner.id)
    const category = await makeCategory(owner.id, org.id)

    const member = await makeUser({ email: 'member@example.com' })
    await makeMember(member.id, org.id, 'member')

    const recurrence = await makeRecurrence(owner.id, org.id, category.id)

    const token = await authenticate(app, 'member@example.com')

    const response = await supertest(app.server)
      .put(`/orgs/${org.slug}/recurrences/${recurrence.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Updated Salary',
        type: 'income',
        categoryId: validCategory
          ? category.id
          : '00000000-0000-0000-0000-000000000000',
        amount: 6000,
        status: 'active',
        frequency: 'monthly',
        interval: 1,
        startDate: new Date().toISOString(),
      })

    expect(response.status).toBe(403)
    expect(await db.select().from(schema.recurrences)).toEqual([recurrence])
  })

  it('should not be able to update a non existing recurrence', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)
    const category = await makeCategory(user.id, org.id)

    const token = await authenticate(app)

    const response = await supertest(app.server)
      .put(`/orgs/${org.slug}/recurrences/00000000-0000-0000-0000-000000000000`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Updated',
        type: 'income',
        categoryId: category.id,
        amount: 6000,
        status: 'active',
        frequency: 'monthly',
        interval: 1,
        startDate: new Date().toISOString(),
      })

    expect(response.status).toBe(404)
  })

  it('should not be able to update a recurrence without authentication', async () => {
    const response = await supertest(app.server)
      .put('/orgs/any-slug/recurrences/00000000-0000-0000-0000-000000000000')
      .send({
        title: 'Updated',
        type: 'income',
        categoryId: '00000000-0000-0000-0000-000000000000',
        amount: 6000,
        status: 'active',
        frequency: 'monthly',
        interval: 1,
        startDate: new Date().toISOString(),
      })

    expect(response.status).toBe(401)
  })
})
