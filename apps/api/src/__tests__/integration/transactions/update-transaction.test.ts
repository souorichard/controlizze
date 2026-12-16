// src/__tests__/integration/transactions/update-transaction.test.ts
import { randomUUID } from 'node:crypto'
import { eq } from 'drizzle-orm'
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

describe('PUT /orgs/:slug/transactions/:transactionId', () => {
  let app: Awaited<ReturnType<typeof createTestApp>>

  beforeEach(async () => {
    app = await createTestApp()
    await cleanDatabase()
  })

  afterEach(async () => {
    await app.close()
  })

  it('should be able to update a transaction as OWNER', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)
    const category = await makeCategory(user.id, org.id)
    const transaction = await makeTransaction(user.id, org.id, {
      categoryId: category.id,
    })

    const token = await authenticate(app)

    const response = await supertest(app.server)
      .put(`/orgs/${org.slug}/transactions/${transaction.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Updated',
        type: 'expense',
        categoryId: category.id,
        amount: 200,
        status: 'paid',
      })

    expect(response.status).toBe(204)
  })

  it('should be able to update own transaction as MEMBER', async () => {
    const owner = await makeUser()
    const org = await makeOrganization(owner.id)
    const category = await makeCategory(owner.id, org.id)

    const member = await makeUser({ email: 'member@example.com' })
    await makeMember(member.id, org.id, 'member')

    const transaction = await makeTransaction(member.id, org.id, {
      categoryId: category.id,
    })

    const token = await authenticate(app, 'member@example.com')

    const response = await supertest(app.server)
      .put(`/orgs/${org.slug}/transactions/${transaction.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Updated',
        type: 'expense',
        categoryId: category.id,
        amount: 200,
        status: 'paid',
      })

    expect(response.status).toBe(204)
  })

  it('should not be able to update another member transaction as MEMBER', async () => {
    const owner = await makeUser()
    const org = await makeOrganization(owner.id)
    const category = await makeCategory(owner.id, org.id)

    const member = await makeUser({ email: 'member@example.com' })
    await makeMember(member.id, org.id, 'member')

    const transaction = await makeTransaction(owner.id, org.id, {
      categoryId: category.id,
    })

    const token = await authenticate(app, 'member@example.com')

    const response = await supertest(app.server)
      .put(`/orgs/${org.slug}/transactions/${transaction.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Updated',
        type: 'expense',
        categoryId: category.id,
        amount: 200,
        status: 'paid',
      })

    expect(response.status).toBe(403)
    expect(response.body).toEqual({
      message: 'You do not have permission to update this transaction',
    })
  })

  it('should not be able to update a non existing transaction', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)
    const category = await makeCategory(user.id, org.id)

    const token = await authenticate(app)

    const response = await supertest(app.server)
      .put(
        `/orgs/${org.slug}/transactions/00000000-0000-0000-0000-000000000000`,
      )
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Updated',
        type: 'expense',
        categoryId: category.id,
        amount: 200,
        status: 'paid',
      })

    expect(response.status).toBe(404)
  })

  it.each([
    { scenario: 'without authentication' },
    { scenario: 'with an invalid token', token: 'invalid-token' },
  ])('should not be able to update a transaction $scenario', async ({
    token,
  }) => {
    const request = supertest(app.server).put(
      '/orgs/any-slug/transactions/00000000-0000-0000-0000-000000000000',
    )
    if (token) request.set('Authorization', `Bearer ${token}`)

    const response = await request.send({
      title: 'Updated',
      type: 'expense',
      categoryId: '00000000-0000-0000-0000-000000000000',
      amount: 200,
      status: 'paid',
    })

    expect(response.status).toBe(401)
  })

  describe('recurrence link', () => {
    async function prepareUpdate() {
      const user = await makeUser()
      const org = await makeOrganization(user.id)
      const category = await makeCategory(user.id, org.id)
      const recurrence = await makeRecurrence(user.id, org.id, category.id)
      const transaction = await makeTransaction(user.id, org.id, {
        categoryId: category.id,
        recurrenceId: recurrence.id,
      })
      const token = await authenticate(app)

      function updateTransaction(link: { recurrenceId?: string | null } = {}) {
        return supertest(app.server)
          .put(`/orgs/${org.slug}/transactions/${transaction.id}`)
          .set('Authorization', `Bearer ${token}`)
          .send({
            title: 'Updated',
            type: 'expense',
            categoryId: category.id,
            amount: 200,
            status: 'paid',
            ...link,
          })
      }

      async function getPersistedTransaction() {
        const [persisted] = await db
          .select()
          .from(schema.transactions)
          .where(eq(schema.transactions.id, transaction.id))

        return persisted
      }

      return {
        user,
        org,
        category,
        transaction,
        updateTransaction,
        getPersistedTransaction,
      }
    }

    it('should replace the link with a recurrence from the same organization', async () => {
      const {
        user,
        org,
        category,
        updateTransaction,
        getPersistedTransaction,
      } = await prepareUpdate()
      const recurrence = await makeRecurrence(user.id, org.id, category.id)

      const response = await updateTransaction({ recurrenceId: recurrence.id })

      expect(response.status).toBe(204)
      expect(await getPersistedTransaction()).toMatchObject({
        orgId: org.id,
        title: 'Updated',
        recurrenceId: recurrence.id,
      })
    })

    it('should preserve the link when recurrenceId is omitted', async () => {
      const { transaction, updateTransaction, getPersistedTransaction } =
        await prepareUpdate()

      const response = await updateTransaction()

      expect(response.status).toBe(204)
      expect(await getPersistedTransaction()).toMatchObject({
        title: 'Updated',
        recurrenceId: transaction.recurrenceId,
      })
    })

    it('should remove the link when recurrenceId is null', async () => {
      const { updateTransaction, getPersistedTransaction } =
        await prepareUpdate()

      const response = await updateTransaction({ recurrenceId: null })

      expect(response.status).toBe(204)
      expect(await getPersistedTransaction()).toMatchObject({
        title: 'Updated',
        recurrenceId: null,
      })
    })

    it('should reject a nonexistent recurrence without changing the transaction', async () => {
      const { transaction, updateTransaction, getPersistedTransaction } =
        await prepareUpdate()

      const response = await updateTransaction({ recurrenceId: randomUUID() })

      expect(response.status).toBe(400)
      expect(response.body).toEqual({ message: 'Recurrence not found' })
      expect(await getPersistedTransaction()).toEqual(transaction)
    })

    it('should reject a recurrence from another organization without changing the transaction', async () => {
      const { user, transaction, updateTransaction, getPersistedTransaction } =
        await prepareUpdate()
      const otherOrg = await makeOrganization(user.id, { slug: 'other-org' })
      const otherCategory = await makeCategory(user.id, otherOrg.id)
      const recurrence = await makeRecurrence(
        user.id,
        otherOrg.id,
        otherCategory.id,
      )

      const response = await updateTransaction({ recurrenceId: recurrence.id })

      expect(response.status).toBe(400)
      expect(response.body).toEqual({ message: 'Recurrence not found' })
      expect(await getPersistedTransaction()).toEqual(transaction)
    })

    it('should reject a malformed recurrence ID without changing the transaction', async () => {
      const { transaction, updateTransaction, getPersistedTransaction } =
        await prepareUpdate()

      const response = await updateTransaction({ recurrenceId: 'invalid-uuid' })

      expect(response.status).toBe(400)
      expect(response.body).toMatchObject({
        statusCode: 400,
        message: 'Validation error',
        errors: [{ message: 'Invalid UUID' }],
      })
      expect(await getPersistedTransaction()).toEqual(transaction)
    })
  })
})
