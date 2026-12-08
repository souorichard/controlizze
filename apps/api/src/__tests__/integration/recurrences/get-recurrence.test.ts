import supertest from 'supertest'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createTestApp } from '../../helpers/app.ts'
import { authenticate } from '../../helpers/auth.ts'
import { cleanDatabase } from '../../helpers/db.ts'
import {
  makeCategory,
  makeOrganization,
  makeRecurrence,
  makeUser,
} from '../../helpers/factories.ts'

describe('GET /orgs/:slug/recurrences/:recurrenceId', () => {
  let app: Awaited<ReturnType<typeof createTestApp>>

  beforeEach(async () => {
    app = await createTestApp()
    await cleanDatabase()
  })

  afterEach(async () => {
    await app.close()
  })

  it('should be able to get a recurrence details', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)
    const category = await makeCategory(user.id, org.id)

    const recurrence = await makeRecurrence(user.id, org.id, category.id)

    const token = await authenticate(app)

    const response = await supertest(app.server)
      .get(`/orgs/${org.slug}/recurrences/${recurrence.id}`)
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(200)
    expect(response.body.recurrence).toMatchObject({
      id: recurrence.id,
      nextExecutionDate: recurrence.nextExecutionDate.toISOString(),
      lastGeneratedAt: null,
      isScheduleEnded: false,
    })
  })

  it('exposes an exhausted schedule without changing its active status', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)
    const category = await makeCategory(user.id, org.id)
    const endDate = new Date('2026-02-28T12:00:00.000Z')
    const nextExecutionDate = new Date('2026-03-31T12:00:00.000Z')
    const recurrence = await makeRecurrence(user.id, org.id, category.id, {
      startDate: new Date('2026-01-31T12:00:00.000Z'),
      endDate,
      lastGeneratedAt: endDate,
      nextExecutionDate,
    })
    const token = await authenticate(app)

    const response = await app.inject({
      url: `/orgs/${org.slug}/recurrences/${recurrence.id}`,
      headers: { authorization: `Bearer ${token}` },
    })

    expect(response.statusCode).toBe(200)
    expect(response.json().recurrence).toMatchObject({
      id: recurrence.id,
      status: 'active',
      lastGeneratedAt: endDate.toISOString(),
      nextExecutionDate: nextExecutionDate.toISOString(),
      isScheduleEnded: true,
    })
  })
})
