// src/__tests__/integration/transactions/create-transaction.test.ts
import { randomUUID } from 'node:crypto'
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
  makeUser,
} from '../../helpers/factories.ts'

describe('POST /orgs/:slug/transactions', () => {
  let app: Awaited<ReturnType<typeof createTestApp>>

  beforeEach(async () => {
    app = await createTestApp()
    await cleanDatabase()
  })

  afterEach(async () => {
    await app.close()
  })

  it('should be able to create a transaction', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)
    const category = await makeCategory(user.id, org.id)

    const token = await authenticate(app)

    const response = await supertest(app.server)
      .post(`/orgs/${org.slug}/transactions`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Groceries',
        type: 'expense',
        categoryId: category.id,
        amount: 150,
        status: 'paid',
      })

    expect(response.status).toBe(201)
    expect(response.body).toHaveProperty('transactionId')
  })

  it('should be able to create a transaction as MEMBER', async () => {
    const owner = await makeUser()
    const org = await makeOrganization(owner.id)
    const category = await makeCategory(owner.id, org.id)

    const member = await makeUser({ email: 'member@example.com' })
    await makeMember(member.id, org.id, 'member')

    const token = await authenticate(app, 'member@example.com')

    const response = await supertest(app.server)
      .post(`/orgs/${org.slug}/transactions`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Groceries',
        type: 'expense',
        categoryId: category.id,
        amount: 150,
        status: 'paid',
      })

    expect(response.status).toBe(201)
  })

  it('should not be able to create a transaction without authentication', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)

    const response = await supertest(app.server)
      .post(`/orgs/${org.slug}/transactions`)
      .send({
        title: 'Groceries',
        type: 'expense',
        categoryId: '00000000-0000-0000-0000-000000000000',
        amount: 150,
        status: 'paid',
      })

    expect(response.status).toBe(401)
  })

  describe('recurrence link', () => {
    async function prepareCreation() {
      const user = await makeUser()
      const org = await makeOrganization(user.id)
      const category = await makeCategory(user.id, org.id)
      const token = await authenticate(app)

      function createTransaction(link: { recurrenceId?: string | null } = {}) {
        return supertest(app.server)
          .post(`/orgs/${org.slug}/transactions`)
          .set('Authorization', `Bearer ${token}`)
          .send({
            title: 'Groceries',
            type: 'expense',
            categoryId: category.id,
            amount: 150,
            status: 'paid',
            ...link,
          })
      }

      return { user, org, category, createTransaction }
    }

    it('should link a recurrence from the same organization', async () => {
      const { user, org, category, createTransaction } = await prepareCreation()
      const recurrence = await makeRecurrence(user.id, org.id, category.id)

      const response = await createTransaction({ recurrenceId: recurrence.id })

      expect(response.status).toBe(201)
      expect(await db.select().from(schema.transactions)).toMatchObject([
        {
          id: response.body.transactionId,
          orgId: org.id,
          recurrenceId: recurrence.id,
        },
      ])
    })

    it.each([
      { description: 'omitted', link: {} },
      { description: 'null', link: { recurrenceId: null } },
    ])('should create without a recurrence when recurrenceId is $description', async ({
      link,
    }) => {
      const { org, createTransaction } = await prepareCreation()

      const response = await createTransaction(link)

      expect(response.status).toBe(201)
      expect(await db.select().from(schema.transactions)).toMatchObject([
        { id: response.body.transactionId, orgId: org.id, recurrenceId: null },
      ])
    })

    it('should reject a nonexistent recurrence without creating a transaction', async () => {
      const { createTransaction } = await prepareCreation()

      const response = await createTransaction({ recurrenceId: randomUUID() })

      expect(response.status).toBe(400)
      expect(response.body).toEqual({ message: 'Recurrence not found' })
      expect(await db.select().from(schema.transactions)).toEqual([])
    })

    it('should reject a recurrence from another organization without creating a transaction', async () => {
      const { user, createTransaction } = await prepareCreation()
      const otherOrg = await makeOrganization(user.id, { slug: 'other-org' })
      const otherCategory = await makeCategory(user.id, otherOrg.id)
      const recurrence = await makeRecurrence(
        user.id,
        otherOrg.id,
        otherCategory.id,
      )

      const response = await createTransaction({ recurrenceId: recurrence.id })

      expect(response.status).toBe(400)
      expect(response.body).toEqual({ message: 'Recurrence not found' })
      expect(await db.select().from(schema.transactions)).toEqual([])
    })

    it('should reject a malformed recurrence ID without creating a transaction', async () => {
      const { createTransaction } = await prepareCreation()

      const response = await createTransaction({ recurrenceId: 'invalid-uuid' })

      expect(response.status).toBe(400)
      expect(response.body).toMatchObject({
        statusCode: 400,
        message: 'Validation error',
        errors: [{ message: 'Invalid UUID' }],
      })
      expect(await db.select().from(schema.transactions)).toEqual([])
    })
  })
})
