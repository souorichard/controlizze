import { eq } from 'drizzle-orm'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
import { createTestApp } from '../../helpers/app.ts'
import { cleanDatabase } from '../../helpers/db.ts'
import {
  makeCategory,
  makeOrganization,
  makeUser,
} from '../../helpers/factories.ts'

const conflict = { message: 'A category with this name already exists' }
const color = 'var(--chart-4)'

let app: Awaited<ReturnType<typeof createTestApp>>
let owner: Awaited<ReturnType<typeof makeUser>>
let org: Awaited<ReturnType<typeof makeOrganization>>
let headers: { authorization: string }
let url: string

beforeEach(async () => {
  await cleanDatabase()
  app = await createTestApp()
  owner = await makeUser()
  org = await makeOrganization(owner.id)
  headers = { authorization: `Bearer ${app.jwt.sign({ sub: owner.id })}` }
  url = `/orgs/${org.slug}/categories`
})

afterEach(async () => {
  await app.close()
})

function categoryRows(organizationId = org.id) {
  return db.query.categories.findMany({
    where: eq(schema.categories.orgId, organizationId),
  })
}

it.each([
  'Food',
  '  Food  ',
])('rejects creating the duplicate name %j', async (name) => {
  const existing = await makeCategory(owner.id, org.id)

  const response = await app.inject({
    method: 'POST',
    url,
    headers,
    payload: { name, color },
  })

  expect(response.statusCode).toBe(409)
  expect(response.json()).toEqual(conflict)
  expect(await categoryRows()).toEqual([existing])
})

it.each([
  'Food',
  '  Food  ',
])('rejects renaming to %j without modifying either category', async (name) => {
  const existing = await makeCategory(owner.id, org.id)
  const editable = await makeCategory(owner.id, org.id, {
    name: 'Office',
    slug: 'office',
  })

  const response = await app.inject({
    method: 'PUT',
    url: `${url}/${editable.id}`,
    headers,
    payload: { name, color },
  })

  expect(response.statusCode).toBe(409)
  expect(response.json()).toEqual(conflict)
  const rows = await categoryRows()
  expect(rows).toEqual(expect.arrayContaining([existing, editable]))
  expect(rows).toHaveLength(2)
})

it('accepts its own name, including an edit that changes only the color', async () => {
  const category = await makeCategory(owner.id, org.id)

  for (const updatedColor of [category.color, color]) {
    const response = await app.inject({
      method: 'PUT',
      url: `${url}/${category.id}`,
      headers,
      payload: { name: category.name, color: updatedColor },
    })

    expect(response.statusCode).toBe(204)
    expect(response.payload).toBe('')
    expect(await categoryRows()).toEqual([{ ...category, color: updatedColor }])
  }
})

it('accepts the same name on creation and editing in separate organizations', async () => {
  const existing = await makeCategory(owner.id, org.id)
  const other = await makeOrganization(owner.id, { slug: 'other-org' })
  const editable = await makeCategory(owner.id, other.id, {
    name: 'Office',
    slug: 'office',
  })

  const creation = await app.inject({
    method: 'POST',
    url,
    headers,
    payload: { name: 'Office', color },
  })
  const update = await app.inject({
    method: 'PUT',
    url: `/orgs/${other.slug}/categories/${editable.id}`,
    headers,
    payload: { name: existing.name, color },
  })

  expect(update.statusCode).toBe(204)
  expect(creation.statusCode).toBe(201)
  expect(await categoryRows(other.id)).toEqual([
    { ...editable, name: existing.name, slug: existing.slug, color },
  ])
  expect(await categoryRows()).toEqual(
    expect.arrayContaining([
      existing,
      expect.objectContaining({ name: 'Office' }),
    ]),
  )
})

it('allows names differing in case or accent to share a slug after editing', async () => {
  const existing = await makeCategory(owner.id, org.id, {
    name: 'Café',
    slug: 'cafe',
  })
  const editable = await makeCategory(owner.id, org.id)

  const creation = await app.inject({
    method: 'POST',
    url,
    headers,
    payload: { name: 'CAFÉ', color },
  })
  const update = await app.inject({
    method: 'PUT',
    url: `${url}/${editable.id}`,
    headers,
    payload: { name: 'Cafe', color },
  })

  expect(creation.statusCode).toBe(201)
  expect(update.statusCode).toBe(204)
  const rows = await categoryRows()
  expect(rows).toHaveLength(3)
  expect(rows).toEqual(
    expect.arrayContaining([
      existing,
      { ...editable, name: 'Cafe', slug: 'cafe', color },
      expect.objectContaining({ name: 'CAFÉ', slug: 'cafe' }),
    ]),
  )
})

it('commits only one of two concurrent creations with the same name', async () => {
  const results = await Promise.all(
    ['Travel', '  Travel  '].map((name) =>
      app.inject({ method: 'POST', url, headers, payload: { name, color } }),
    ),
  )

  expect(results.map(({ statusCode }) => statusCode).sort()).toEqual([201, 409])
  const created = results.find(({ statusCode }) => statusCode === 201)
  expect(results.find(({ statusCode }) => statusCode === 409)?.json()).toEqual(
    conflict,
  )
  expect(await categoryRows()).toEqual([
    expect.objectContaining({
      id: created?.json().categoryId,
      name: 'Travel',
      slug: 'travel',
      color,
    }),
  ])
})

it('commits only one of two concurrent renames and preserves the losing record', async () => {
  const first = await makeCategory(owner.id, org.id)
  const second = await makeCategory(owner.id, org.id, {
    name: 'Office',
    slug: 'office',
  })
  const categories = [first, second]
  const results = await Promise.all(
    categories.map(({ id }) =>
      app.inject({
        method: 'PUT',
        url: `${url}/${id}`,
        headers,
        payload: { name: 'Travel', color },
      }),
    ),
  )

  expect(results.map(({ statusCode }) => statusCode).sort()).toEqual([204, 409])
  const winner = results.findIndex(({ statusCode }) => statusCode === 204)
  expect(results.find(({ statusCode }) => statusCode === 409)?.json()).toEqual(
    conflict,
  )
  const rows = await categoryRows()
  expect(rows).toHaveLength(2)
  expect(rows).toEqual(
    expect.arrayContaining(
      categories.map((category, index) =>
        index === winner
          ? { ...category, name: 'Travel', slug: 'travel', color }
          : category,
      ),
    ),
  )
})

it('publishes the conflict responses for creation and editing in OpenAPI', () => {
  const { paths } = app.swagger()
  const response = {
    content: {
      'application/json': {
        schema: {
          type: 'object',
          required: ['message'],
          properties: { message: { type: 'string' } },
        },
      },
    },
  }

  expect(
    paths?.['/orgs/{slug}/categories/']?.post?.responses?.['409'],
  ).toMatchObject(response)
  expect(
    paths?.['/orgs/{slug}/categories/{categoryId}/']?.put?.responses?.['409'],
  ).toMatchObject(response)
})
