import { beforeEach, expect, test, vi } from 'vitest'
import { deleteTransaction } from './delete-transaction'
import { updateTransaction } from './update-transaction'

const { fetchUpstream } = vi.hoisted(() => ({
  fetchUpstream: vi.fn<typeof globalThis.fetch>(),
}))

vi.mock('../api-client', async () => {
  const { default: ky } = await import('ky')

  return {
    api: ky.create({
      baseUrl: 'https://api.example.test',
      fetch: fetchUpstream,
    }),
  }
})

const target = {
  org: 'workshop',
  transactionId: '550e8400-e29b-41d4-a716-446655440000',
}

const changes = {
  title: 'Supplies',
  description: 'Office supplies',
  type: 'expense',
  categoryId: '550e8400-e29b-41d4-a716-446655440001',
  amount: 12.5,
  status: 'paid',
  transactionDate: '2026-12-04',
} as const

const mutations = [
  {
    method: 'PUT',
    body: changes,
    execute: () => updateTransaction({ ...target, ...changes }),
  },
  {
    method: 'DELETE',
    body: null,
    execute: () => deleteTransaction(target),
  },
]

beforeEach(() => {
  fetchUpstream.mockReset()
})

test.each(mutations)('$method resolves without a body on 204', async ({
  method,
  body,
  execute,
}) => {
  let received: { method: string; url: string; body: unknown } | undefined
  fetchUpstream.mockImplementationOnce(async (input, init) => {
    const request = new Request(input, init)
    received = {
      method: request.method,
      url: request.url,
      body: request.body === null ? null : await request.json(),
    }
    return new Response(null, { status: 204 })
  })

  await expect(execute()).resolves.toBeUndefined()

  expect(fetchUpstream).toHaveBeenCalledOnce()
  expect(received).toEqual({
    method,
    url: `https://api.example.test/orgs/${target.org}/transactions/${target.transactionId}`,
    body,
  })
})

test.each(mutations)('$method propagates HTTP errors', async ({ execute }) => {
  const error = { message: 'Access denied' }
  fetchUpstream.mockResolvedValueOnce(Response.json(error, { status: 403 }))

  await expect(execute()).rejects.toMatchObject({
    name: 'HTTPError',
    response: { status: 403 },
    data: error,
  })
  expect(fetchUpstream).toHaveBeenCalledOnce()
})
