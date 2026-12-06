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

const fixtures = [
  ['transactions-amount', { amount: 12, diffFromLastMonth: 0 }],
  ['pending-transactions', { amount: 0, count: 0 }],
  ['transactions-balance', { amount: -12, diffFromLastMonth: null }],
  [
    'transactions-per-month',
    { transactions: [{ date: '2026-01-01', incomes: 15, expenses: 5 }] },
  ],
  ['top-expense-categories', { categories: [], totalAmount: 0 }],
  ['monthly-balance', { balances: [{ date: '2026-01-01', amount: 10 }] }],
  ['recent-transactions', { transactions: [] }],
] as const

function readMetric(metric: string, search = '', signal?: AbortSignal) {
  return GET(
    new Request(
      `https://web.example.test/api/orgs/workshop/metrics/${metric}${search}`,
      { signal },
    ),
    { params: Promise.resolve({ slug: 'workshop', metric }) },
  )
}

beforeEach(() => {
  fetchUpstream.mockReset()
})

test.each(
  fixtures,
)('proxies %s and preserves its response and the explicit organization', async (metric, data) => {
  fetchUpstream.mockResolvedValueOnce(
    Response.json(data, {
      headers: { 'X-RateLimit-Remaining': '18', 'Set-Cookie': 'internal=only' },
    }),
  )

  const response = await readMetric(metric)

  expect(response.status).toBe(200)
  expect(response.headers.get('Cache-Control')).toBe('private, no-store')
  expect(response.headers.get('X-RateLimit-Remaining')).toBe('18')
  expect(response.headers.has('Set-Cookie')).toBe(false)
  expect(await response.json()).toEqual(data)

  const [[request]] = fetchUpstream.mock.calls
  expect(request.method).toBe('GET')
  expect(request.url).toBe(
    `https://api.example.test/orgs/workshop/metrics/${metric}`,
  )
  expect(request.headers.get('Authorization')).toBe('Bearer test-session')
  expect(request.cache).toBe('no-store')
})

test.each([
  [
    'transactions-amount',
    '?type=income&accumulated=false&ignored=true',
    '?type=income&accumulated=false',
  ],
  ['transactions-per-month', '?months=3', '?months=3'],
  ['monthly-balance', '?months=4', '?months=4'],
  ['recent-transactions', '?limit=2', '?limit=2'],
  ['recent-transactions', '?limit=', '?limit='],
])('forwards the relevant query parameters for %s', async (metric, search, expected) => {
  fetchUpstream.mockResolvedValueOnce(Response.json({}))
  await readMetric(metric, search)

  expect(new URL(fetchUpstream.mock.calls[0][0].url).search).toBe(expected)
})

test.each([
  'unknown',
  'constructor',
  '__proto__',
])('rejects the unlisted metric %s before calling the API', async (metric) => {
  const response = await readMetric(metric)

  expect(response.status).toBe(404)
  expect(response.headers.get('Cache-Control')).toBe('private, no-store')
  expect(fetchUpstream).not.toHaveBeenCalled()
})

test.each([
  400, 401, 403, 404, 429, 500, 503,
])('preserves upstream status %i and error details without retrying', async (status) => {
  const data = {
    statusCode: status,
    message: 'Request failed',
    errors: [{ path: ['months'], message: 'Invalid number' }],
  }
  const headers: Record<string, string> | undefined =
    status === 429
      ? { 'Retry-After': '9', 'X-RateLimit-Remaining': '0' }
      : status === 401
        ? { 'WWW-Authenticate': 'Bearer' }
        : undefined
  fetchUpstream.mockResolvedValueOnce(Response.json(data, { status, headers }))

  const response = await readMetric('monthly-balance', '?months=invalid')

  expect(response.status).toBe(status)
  expect(response.headers.get('Cache-Control')).toBe('private, no-store')
  for (const [name, value] of Object.entries(headers ?? {})) {
    expect(response.headers.get(name)).toBe(value)
  }
  expect(fetchUpstream).toHaveBeenCalledTimes(1)
  expect(await response.json()).toEqual(data)
})

test('returns a generic uncached error when the API is unavailable', async () => {
  fetchUpstream.mockRejectedValueOnce(new Error('Private upstream details'))

  const response = await readMetric('pending-transactions')

  expect(response.status).toBe(502)
  expect(response.headers.get('Cache-Control')).toBe('private, no-store')
  expect(await response.json()).toEqual({ message: 'Unable to load metric' })
  expect(fetchUpstream).toHaveBeenCalledTimes(1)
})

test('cancels upstream work when the incoming request is aborted', async () => {
  const started = Promise.withResolvers<Request>()
  fetchUpstream.mockImplementationOnce((request) => {
    started.resolve(request)
    return new Promise((_, reject) => {
      request.signal.addEventListener(
        'abort',
        () => reject(request.signal.reason),
        { once: true },
      )
    })
  })
  const controller = new AbortController()
  const response = readMetric('pending-transactions', '', controller.signal)
  const upstreamRequest = await started.promise

  controller.abort()

  await expect(response).rejects.toMatchObject({ name: 'AbortError' })
  expect(upstreamRequest.signal.aborted).toBe(true)
  expect(fetchUpstream).toHaveBeenCalledTimes(1)
})
