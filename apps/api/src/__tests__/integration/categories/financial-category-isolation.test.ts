import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createTestApp } from '../../helpers/app.ts'
import { cleanDatabase } from '../../helpers/db.ts'
import {
  makeCategory,
  makeOrganization,
  makeRecurrence,
  makeTransaction,
  makeUser,
} from '../../helpers/factories.ts'

describe.each([
  { collection: 'transactions', resource: 'transaction' },
  { collection: 'recurrences', resource: 'recurrence' },
])('$collection category isolation', ({ collection, resource }) => {
  let app: Awaited<ReturnType<typeof createTestApp>>

  beforeEach(async () => {
    app = await createTestApp()
    await cleanDatabase()
  })

  afterEach(async () => {
    await app.close()
  })

  it('preserves records and scopes category details, slug filters and counts to the organization', async () => {
    const user = await makeUser()
    const org = await makeOrganization(user.id)
    const other = await makeOrganization(user.id, { slug: 'other-org' })
    const [local, localWithSameSlug, foreignWithSameSlug, foreign] =
      await Promise.all([
        makeCategory(user.id, org.id, { name: 'Travel', slug: 'travel' }),
        makeCategory(user.id, org.id, { name: 'Travel!', slug: 'travel' }),
        makeCategory(user.id, other.id, {
          name: 'External travel',
          slug: 'travel',
          color: '#176543',
        }),
        makeCategory(user.id, other.id, {
          name: 'External only',
          slug: 'external-only',
          color: '#267654',
        }),
      ])

    function makeRecord(
      organizationId: string,
      categoryId: string | null,
      date: Date,
    ) {
      if (collection === 'transactions') {
        return makeTransaction(user.id, organizationId, {
          categoryId,
          createdAt: date,
          transactionDate: date,
        })
      }

      return makeRecurrence(user.id, organizationId, categoryId ?? local.id, {
        categoryId,
        createdAt: date,
      })
    }

    const expected = await Promise.all(
      [
        { categoryId: foreignWithSameSlug.id, category: null },
        { categoryId: localWithSameSlug.id, category: localWithSameSlug },
        { categoryId: null, category: null },
        { categoryId: foreign.id, category: null },
        { categoryId: local.id, category: local },
      ].map(async ({ categoryId, category }, index) => {
        const { id } = await makeRecord(
          org.id,
          categoryId,
          new Date(Date.UTC(2026, 6, 5 - index, 15)),
        )
        return {
          id,
          category: category && {
            id: category.id,
            name: category.name,
            color: category.color,
          },
        }
      }),
    )
    const otherRecord = await makeRecord(
      other.id,
      foreignWithSameSlug.id,
      new Date('2026-07-06T15:00:00.000Z'),
    )

    const headers = {
      authorization: `Bearer ${app.jwt.sign({ sub: user.id })}`,
    }
    const path = `/orgs/${org.slug}/${collection}`
    const request = (suffix: string) =>
      app.inject({ url: `${path}${suffix}`, headers })

    async function expectPage(
      query: string,
      page: number,
      perPage: number,
      total: number,
      records: typeof expected,
    ) {
      const response = await request(`?page=${page}&perPage=${perPage}${query}`)
      expect(response.statusCode).toBe(200)
      expect(response.json()).toMatchObject({
        [collection]: records,
        meta: { page, perPage, total, totalPages: Math.ceil(total / perPage) },
      })
    }

    await expectPage('', 1, 2, 5, expected.slice(0, 2))
    await expectPage('', 2, 2, 5, expected.slice(2, 4))
    await expectPage('', 3, 2, 5, expected.slice(4))
    await expectPage('&categorySlug=travel', 1, 1, 2, [expected[1]])
    await expectPage('&categorySlug=travel', 2, 1, 2, [expected[4]])
    await expectPage('&categorySlug=travel', 3, 1, 2, [])
    await expectPage('&categorySlug=external-only', 1, 1, 0, [])

    for (const record of expected) {
      const response = await request(`/${record.id}`)
      expect(response.statusCode).toBe(200)
      expect(response.json()).toMatchObject({ [resource]: record })
    }

    expect((await request(`/${otherRecord.id}`)).statusCode).toBe(404)
  })
})
