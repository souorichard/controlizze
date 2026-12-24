import { expect, test, vi } from 'vitest'
import { updateCategoryAction } from './actions'

const { fetchUpstream } = vi.hoisted(() => ({
  fetchUpstream: vi.fn<typeof globalThis.fetch>(),
}))

vi.mock('@/http/api-client', async () => {
  const { default: ky } = await import('ky')
  return {
    api: ky.create({
      baseUrl: 'https://api.example.test',
      fetch: fetchUpstream,
    }),
  }
})

test('edits the category with one PUT to its ID', async () => {
  const categoryId = '550e8400-e29b-41d4-a716-446655440000'
  const values = { name: 'Workshop supplies', color: 'var(--chart-20)' }
  let request: Request | undefined
  fetchUpstream.mockImplementationOnce(async (input, init) => {
    request = new Request(input, init)
    return new Response(null, { status: 204 })
  })

  await expect(
    updateCategoryAction('workshop', categoryId, values),
  ).resolves.toEqual({
    success: true,
    message: 'Successfully updated category',
  })
  expect(fetchUpstream).toHaveBeenCalledOnce()
  expect(request?.method).toBe('PUT')
  expect(request?.url).toBe(
    `https://api.example.test/orgs/workshop/categories/${categoryId}`,
  )
  await expect(request?.json()).resolves.toEqual(values)
})
