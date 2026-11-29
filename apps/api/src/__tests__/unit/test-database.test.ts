import { describe, expect, it } from 'vitest'
import { assertTestDatabase } from '../helpers/test-database.ts'

const testUrl = 'postgresql://localhost:5433/controlizze-db-test'

describe('assertTestDatabase', () => {
  it('accepts the dedicated local test database in test mode', () => {
    expect(() => assertTestDatabase('test', testUrl)).not.toThrow()
  })

  it('rejects cleanup outside test mode', () => {
    expect(() => assertTestDatabase('development', testUrl)).toThrow()
  })

  it.each([
    'postgresql://localhost:5432/controlizze-db',
    'postgresql://localhost:5432/controlizze-db-test',
    'postgresql://localhost:5433/controlizze-db',
    'postgresql://database.example:5433/controlizze-db-test',
    `${testUrl}?host=database.example`,
    undefined,
  ])('rejects unsafe connection settings (%s)', (url) => {
    expect(() => assertTestDatabase('test', url)).toThrow()
  })
})
