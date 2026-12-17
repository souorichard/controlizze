import { beforeEach, expect, test, vi } from 'vitest'
import { createRecurrenceAction, updateRecurrenceAction } from './actions'
import { recurrenceSchema } from './schemas'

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

const recurrence = {
  title: 'Workshop rent',
  type: 'expense',
  category: '550e8400-e29b-41d4-a716-446655440000',
  amount: 1200.5,
  status: 'active',
  frequency: 'monthly',
  interval: 1,
  startDate: '2026-12-04T03:00:00.000Z',
}
const org = 'workshop'
const recurrenceId = '550e8400-e29b-41d4-a716-446655440001'

beforeEach(() => {
  fetchUpstream.mockReset()
})

function captureRequest(response: Response) {
  const received = Promise.withResolvers<{
    method: string
    url: string
    body: unknown
  }>()
  fetchUpstream.mockImplementationOnce(async (input, init) => {
    const request = new Request(input, init)
    received.resolve({
      method: request.method,
      url: request.url,
      body: await request.json(),
    })
    return response
  })
  return received.promise
}

test.each([
  ['', undefined],
  ['  ', undefined],
  ['2027-12-04T03:00:00.000Z', '2027-12-04T03:00:00.000Z'],
] as const)('updates the existing recurrence with end date %j', async (endDate, expectedDate) => {
  const received = captureRequest(new Response(null, { status: 204 }))
  const values = recurrenceSchema.parse({ ...recurrence, endDate })

  await expect(
    updateRecurrenceAction(org, recurrenceId, values),
  ).resolves.toMatchObject({ success: true })

  expect(fetchUpstream).toHaveBeenCalledOnce()
  const request = await received
  expect(request.method).toBe('PUT')
  expect(request.url).toBe(
    `https://api.example.test/orgs/${org}/recurrences/${recurrenceId}`,
  )
  const { category, ...changes } = recurrence
  expect(request.body).toEqual({
    ...changes,
    categoryId: category,
    ...(expectedDate === undefined ? {} : { endDate: expectedDate }),
  })
})

test('omits an empty end date when creating a recurrence', async () => {
  const received = captureRequest(
    Response.json({ recurrenceId }, { status: 201 }),
  )
  const values = recurrenceSchema.parse({ ...recurrence, endDate: '' })

  await expect(createRecurrenceAction(org, values)).resolves.toMatchObject({
    success: true,
  })

  expect(fetchUpstream).toHaveBeenCalledOnce()
  const request = await received
  expect(request.method).toBe('POST')
  expect(request.url).toBe(`https://api.example.test/orgs/${org}/recurrences`)
  expect(request.body).not.toHaveProperty('endDate')
})
