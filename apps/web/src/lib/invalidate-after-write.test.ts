import { QueryClient, QueryObserver } from '@tanstack/react-query'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { invalidateAfterWrite } from './invalidate-after-write'

let client: QueryClient

beforeEach(() => {
  client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false } },
  })
})

afterEach(() => client.clear())

test('rejects late initial responses across sequential writes', async () => {
  const queryKey = ['transactions', 'workshop', { page: '1' }]
  const initial = Promise.withResolvers<string>()
  const afterFirstWrite = Promise.withResolvers<string>()
  const afterSecondWrite = Promise.withResolvers<string>()
  const queryFn = vi
    .fn<(context: { signal: AbortSignal }) => Promise<string>>()
    .mockReturnValueOnce(initial.promise)
    .mockReturnValueOnce(afterFirstWrite.promise)
    .mockReturnValueOnce(afterSecondWrite.promise)
  const observer = new QueryObserver(client, { queryKey, queryFn })
  const stop = observer.subscribe(() => {})
  const filters = { queryKey: ['transactions', 'workshop'] }

  const firstWrite = invalidateAfterWrite(client, filters)
  await vi.waitFor(() => expect(queryFn).toHaveBeenCalledTimes(2))
  expect(queryFn.mock.calls[0][0].signal.aborted).toBe(true)
  const secondWrite = invalidateAfterWrite(client, filters)
  await vi.waitFor(() => expect(queryFn).toHaveBeenCalledTimes(3))
  expect(queryFn.mock.calls[1][0].signal.aborted).toBe(true)

  afterSecondWrite.resolve('current data')
  await Promise.all([firstWrite, secondWrite])
  initial.resolve('data before the first write')
  afterFirstWrite.resolve('data before the second write')
  await Promise.all([initial.promise, afterFirstWrite.promise])

  expect(client.getQueryData(queryKey)).toBe('current data')
  expect(observer.getCurrentResult().isStale).toBe(false)
  stop()
})

test('preserves filters and cancels affected initial requests without refetching inactive queries', async () => {
  const inactiveKey = ['categories', 'workshop', { page: '2' }]
  const optionsKey = ['categories', 'workshop', 'options']
  const otherOrgKey = ['categories', 'studio', { page: '2' }]
  const inactive = Promise.withResolvers<string>()
  const excluded = Promise.withResolvers<string>()
  const unrelated = Promise.withResolvers<string>()
  const queryFn = vi.fn().mockReturnValue(inactive.promise)
  const request = client.fetchQuery({ queryKey: inactiveKey, queryFn })
  const canceled = expect(request).rejects.toThrow('CancelledError')
  const unaffectedRequests = [
    client.fetchQuery({
      queryKey: optionsKey,
      queryFn: () => excluded.promise,
    }),
    client.fetchQuery({
      queryKey: otherOrgKey,
      queryFn: () => unrelated.promise,
    }),
  ]

  await invalidateAfterWrite(client, {
    queryKey: ['categories', 'workshop'],
    predicate: ({ queryKey }) => queryKey[2] !== 'options',
  })
  await canceled
  inactive.resolve('outdated page')
  excluded.resolve('category options')
  unrelated.resolve('other organization')
  await Promise.all(unaffectedRequests)

  expect(queryFn).toHaveBeenCalledOnce()
  expect(client.getQueryData(inactiveKey)).toBeUndefined()
  expect(client.getQueryState(inactiveKey)?.isInvalidated).toBe(true)
  expect(client.getQueryData(optionsKey)).toBe('category options')
  expect(client.getQueryData(otherOrgKey)).toBe('other organization')
})

test('keeps existing data visible during a background refetch', async () => {
  const queryKey = ['metrics', 'workshop', 'balance']
  const response = Promise.withResolvers<string>()
  const queryFn = vi.fn().mockReturnValue(response.promise)
  client.setQueryData(queryKey, 'previous balance')
  const observer = new QueryObserver(client, { queryKey, queryFn })
  const stop = observer.subscribe(() => {})

  const refresh = invalidateAfterWrite(client, { queryKey, exact: true })
  await vi.waitFor(() =>
    expect(observer.getCurrentResult().isFetching).toBe(true),
  )
  expect(observer.getCurrentResult().data).toBe('previous balance')
  expect(observer.getCurrentResult().isLoading).toBe(false)

  response.resolve('updated balance')
  await refresh
  expect(observer.getCurrentResult().data).toBe('updated balance')
  stop()
})
