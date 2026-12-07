import ky from 'ky'
import { updateTag } from 'next/cache'
import { beforeEach, expect, test, vi } from 'vitest'
import { createOrg } from '@/http/orgs/create-org'
import { createOrgAction } from './actions'

vi.mock('next/cache', () => ({ updateTag: vi.fn() }))
vi.mock('@/http/orgs/create-org', () => ({ createOrg: vi.fn() }))
vi.mock('@/http/orgs/get-orgs', () => ({ getOrgs: vi.fn() }))

beforeEach(() => {
  vi.clearAllMocks()
})

test('returns a rate-limit error and leaves the organization cache alone', async () => {
  const client = ky.create({
    fetch: async () =>
      Response.json(
        { message: 'Too many requests' },
        { status: 429, headers: { 'Retry-After': '30' } },
      ),
    retry: 0,
  })
  vi.mocked(createOrg).mockImplementation(() =>
    client.post('https://example.test').json(),
  )

  await expect(createOrgAction({ name: 'Example' })).resolves.toStrictEqual({
    success: false,
    status: 429,
    message: 'Too many requests',
    retryAfter: '30',
  })
  expect(updateTag).not.toHaveBeenCalled()
})

test('expires the organizations cache immediately after successful creation', async () => {
  vi.mocked(createOrg).mockResolvedValue({
    orgId: '550e8400-e29b-41d4-a716-446655440000',
    orgSlug: 'example',
  })

  await expect(createOrgAction({ name: 'Example' })).resolves.toStrictEqual({
    success: true,
    message: 'Successfully created organization',
  })
  expect(updateTag).toHaveBeenCalledExactlyOnceWith('orgs')
})

test('reports successful creation when invalidating the organizations cache fails', async () => {
  vi.mocked(createOrg).mockResolvedValueOnce({
    orgId: '550e8400-e29b-41d4-a716-446655440000',
    orgSlug: 'example',
  })
  vi.mocked(updateTag).mockImplementationOnce(() => {
    throw new Error('Cache unavailable')
  })
  const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)

  try {
    await expect(createOrgAction({ name: 'Example' })).resolves.toStrictEqual({
      success: true,
      message: 'Successfully created organization',
    })
    expect(log).toHaveBeenCalledExactlyOnceWith(
      'Could not invalidate the organizations cache',
    )
  } finally {
    log.mockRestore()
  }
})
