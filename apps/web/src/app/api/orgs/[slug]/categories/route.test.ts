import { beforeEach, expect, test, vi } from 'vitest'
import { GET } from './route'

const { fetchUpstream } = vi.hoisted(() => {
  const fetchUpstream = vi.fn<(request: Request) => Promise<Response>>()
  vi.stubGlobal('fetch', fetchUpstream)
  return { fetchUpstream }
})

vi.mock('@/env', () => ({ env: { API_URL: 'https://api.example.test' } }))
vi.mock('next/headers', () => ({
  cookies: async () =>
    new Map([
      ['auth-token', { value: 'test-session' }],
      ['org', { value: 'other-org' }],
    ]),
}))

beforeEach(() => {
  fetchUpstream.mockReset()
})

function readCategories(search: string, signal?: AbortSignal) {
  return GET(
    new Request(
      `https://web.example.test/api/orgs/workshop/categories${search}`,
      {
        signal,
      },
    ),
    { params: Promise.resolve({ slug: 'workshop' }) },
  )
}

test.each([
  [
    '?page=2&perPage=12&name=Office&ignored=1',
    { page: '2', perPage: '12', name: 'Office' },
  ],
  ['?page=3&perPage=50', { page: '3', perPage: '50' }],
])('forwards only category filters for %s and uses the organization in the URL', async (search, params) => {
  const data = { categories: [], meta: { total: 0, totalPages: 0 } }
  fetchUpstream.mockResolvedValueOnce(Response.json(data))

  const response = await readCategories(search)

  const [[request]] = fetchUpstream.mock.calls
  const url = new URL(request.url)
  expect(url.pathname).toBe('/orgs/workshop/categories')
  expect(Object.fromEntries(url.searchParams)).toEqual(params)
  expect(request.headers.get('Authorization')).toBe('Bearer test-session')
  expect(request.cache).toBe('no-store')
  expect(response.headers.get('Cache-Control')).toBe('private, no-store')
  expect(await response.json()).toEqual(data)
})

test('preserves API errors and Retry-After without retrying upstream', async () => {
  const data = { message: 'Too many requests' }
  fetchUpstream.mockResolvedValueOnce(
    Response.json(data, { status: 429, headers: { 'Retry-After': '5' } }),
  )

  const response = await readCategories('')

  expect(response.status).toBe(429)
  expect(response.headers.get('Retry-After')).toBe('5')
  expect(await response.json()).toEqual(data)
  expect(fetchUpstream).toHaveBeenCalledTimes(1)
})

test('forwards cancellation to the API', async () => {
  const started = Promise.withResolvers<Request>()
  fetchUpstream.mockImplementationOnce((request) => {
    started.resolve(request)
    return new Promise((_, reject) => {
      request.signal.addEventListener(
        'abort',
        () => reject(request.signal.reason),
        {
          once: true,
        },
      )
    })
  })
  const controller = new AbortController()
  const response = readCategories('?perPage=50', controller.signal)
  const upstream = await started.promise

  controller.abort()

  await expect(response).rejects.toMatchObject({ name: 'AbortError' })
  expect(upstream.signal.aborted).toBe(true)
})
