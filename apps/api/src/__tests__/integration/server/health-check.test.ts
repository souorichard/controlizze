import supertest from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../../../db/index.ts'
import { createTestApp } from '../../helpers/app.ts'

describe('GET /health', () => {
  let app: Awaited<ReturnType<typeof createTestApp>>

  beforeEach(async () => {
    app = await createTestApp()
  })

  afterEach(async () => {
    await app.close()
  })

  it('should report process liveness without connecting to the database', async () => {
    const connect = vi.spyOn(db.$client, 'connect').mockImplementation(() => {
      throw new Error('PostgreSQL is unavailable')
    })

    try {
      const response = await supertest(app.server).get('/health')

      expect(response.status).toBe(200)
      expect(response.body).toEqual({
        status: 'OK',
        uptime: expect.any(Number),
        timestamp: expect.any(String),
      })
      expect(response.body.uptime).toBeGreaterThanOrEqual(0)
      expect(new Date(response.body.timestamp).toISOString()).toBe(
        response.body.timestamp,
      )
      expect(connect).not.toHaveBeenCalled()
    } finally {
      connect.mockRestore()
    }
  })
})
