import supertest from 'supertest'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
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

describe('DELETE /orgs/:slug/recurrences/:recurrenceId', () => {
  let app: Awaited<ReturnType<typeof createTestApp>>

  beforeEach(async () => {
    app = await createTestApp()
    await cleanDatabase()
  })

  afterEach(async () => {
    await app.close()
  })

  it('deletes a recurrence as owner and retains its generated transaction', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)
    const category = await makeCategory(user.id, org.id)
    const recurrence = await makeRecurrence(user.id, org.id, category.id)
    const transaction = await makeTransaction(user.id, org.id, {
      recurrenceId: recurrence.id,
      status: 'pending',
    })

    const token = await authenticate(app)

    const response = await supertest(app.server)
      .delete(`/orgs/${org.slug}/recurrences/${recurrence.id}`)
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(204)
    expect(await db.select().from(schema.recurrences)).toEqual([])
    expect(await db.select().from(schema.transactions)).toEqual([
      { ...transaction, recurrenceId: null },
    ])
  })

  it('rejects a member deleting their own recurrence and preserves its history', async () => {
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
      .delete(`/orgs/${org.slug}/recurrences/${recurrence.id}`)
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(403)
    expect(response.body).toEqual({
      message: 'You do not have permission to delete this recurrence',
    })
    expect(await db.select().from(schema.recurrences)).toEqual([recurrence])
    expect(await db.select().from(schema.transactions)).toEqual([transaction])
  })

  it('should not be able to delete another member recurrence as MEMBER', async () => {
    const owner = await makeUser()
    const org = await makeOrganization(owner.id)
    const category = await makeCategory(owner.id, org.id)

    const member = await makeUser({ email: 'member@example.com' })
    await makeMember(member.id, org.id, 'member')

    const recurrence = await makeRecurrence(owner.id, org.id, category.id)

    const token = await authenticate(app, 'member@example.com')

    const response = await supertest(app.server)
      .delete(`/orgs/${org.slug}/recurrences/${recurrence.id}`)
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(403)
  })

  it('should not be able to delete a non existing recurrence', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)

    const token = await authenticate(app)

    const response = await supertest(app.server)
      .delete(
        `/orgs/${org.slug}/recurrences/00000000-0000-0000-0000-000000000000`,
      )
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(404)
  })

  it('should not be able to delete a recurrence without authentication', async () => {
    const response = await supertest(app.server).delete(
      '/orgs/any-slug/recurrences/00000000-0000-0000-0000-000000000000',
    )

    expect(response.status).toBe(401)
  })
})
