import supertest from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createTestApp } from '../../helpers/app.ts'
import { authenticate } from '../../helpers/auth.ts'
import { cleanDatabase } from '../../helpers/db.ts'
import {
  makeOrganization,
  makeTransaction,
  makeUser,
} from '../../helpers/factories.ts'

const reportDate = new Date('2026-07-15T15:00:00.000Z')

describe('GET /orgs/:slug/metrics/pending-transactions', () => {
  let app: Awaited<ReturnType<typeof createTestApp>>

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(reportDate)
    app = await createTestApp()
    await cleanDatabase()
  })

  afterEach(async () => {
    try {
      await app.close()
    } finally {
      vi.useRealTimers()
    }
  })

  async function setupOrganization() {
    const user = await makeUser()
    const org = await makeOrganization(user.id)
    const token = await authenticate(app)

    return {
      user,
      org,
      request: (query = '') =>
        supertest(app.server)
          .get(`/orgs/${org.slug}/metrics/pending-transactions${query}`)
          .set('Authorization', `Bearer ${token}`),
    }
  }

  it('returns a zero total and count without pending entries', async () => {
    const { user, org, request } = await setupOrganization()
    await makeTransaction(user.id, org.id, { status: 'paid', amount: 8509 })
    await makeTransaction(user.id, org.id, { status: 'canceled', amount: 5409 })

    const response = await request()

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ amount: 0, count: 0 })
  })

  it('[temporary characterization] sums pending income and expense across dates without inverting the expense sign', async () => {
    const { user, org, request } = await setupOrganization()
    const other = await makeOrganization(user.id, { slug: 'other-org' })
    await Promise.all([
      makeTransaction(user.id, org.id, {
        type: 'income',
        status: 'pending',
        amount: 3210,
        transactionDate: new Date('2026-05-01T15:00:00.000Z'),
      }),
      makeTransaction(user.id, org.id, {
        type: 'expense',
        status: 'pending',
        amount: 89,
        transactionDate: new Date('2026-08-01T15:00:00.000Z'),
      }),
      makeTransaction(user.id, org.id, {
        type: 'expense',
        status: 'pending',
        amount: 122,
      }),
      makeTransaction(user.id, org.id, { status: 'paid', amount: 10000 }),
      makeTransaction(user.id, org.id, { status: 'canceled', amount: 10000 }),
      makeTransaction(user.id, other.id, { status: 'pending', amount: 10000 }),
    ])

    const response = await request()

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ amount: 34.21, count: 3 })
  })
})
