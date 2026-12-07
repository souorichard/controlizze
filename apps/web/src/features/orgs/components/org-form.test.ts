import {
  QueryClient,
  QueryObserver,
  useQueryClient,
} from '@tanstack/react-query'
import { beforeEach, expect, test, vi } from 'vitest'
import { createOrgAction } from '../actions'
import type { CreateOrgData } from '../schemas'
import { OrgForm } from './org-form'

const { back, handleSubmit, notifyError, notifySuccess, notifyWarning } =
  vi.hoisted(() => ({
    back: vi.fn(),
    handleSubmit:
      vi.fn<(submit: (values: CreateOrgData) => Promise<void>) => void>(),
    notifyError: vi.fn(),
    notifySuccess: vi.fn(),
    notifyWarning: vi.fn(),
  }))

vi.mock('@tanstack/react-query', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-query')>()),
  useQueryClient: vi.fn(),
}))
vi.mock('next/navigation', () => ({ useRouter: () => ({ back }) }))
vi.mock('react-hook-form', () => ({
  useForm: () => ({
    register: () => ({}),
    handleSubmit,
    formState: { errors: {}, isDirty: true, isSubmitting: false },
  }),
}))
vi.mock('sonner', () => ({
  toast: { success: notifySuccess, error: notifyError, warning: notifyWarning },
}))
vi.mock('../actions', () => ({ createOrgAction: vi.fn() }))

beforeEach(() => {
  vi.clearAllMocks()
})

async function submitDialog() {
  OrgForm({ viewMode: 'dialog' })
  const [submit] = handleSubmit.mock.calls[0]

  await submit({ name: 'Example' })
}

function observeOrganizations() {
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity } },
  })
  const queryKey = ['orgs']
  client.setQueryData(queryKey, [])
  const queryFn = vi.fn().mockResolvedValue([{ id: 'org-1', name: 'Example' }])
  const observer = new QueryObserver(client, { queryKey, queryFn })
  const unsubscribe = observer.subscribe(() => undefined)
  vi.mocked(useQueryClient).mockReturnValue(client)

  return {
    organizations: () => client.getQueryData(queryKey),
    queryFn,
    dispose: () => {
      unsubscribe()
      client.clear()
    },
  }
}

test('refreshes the active organization list before closing the modal after creation', async () => {
  vi.mocked(createOrgAction).mockResolvedValue({ success: true })
  const list = observeOrganizations()

  try {
    expect(list.queryFn).not.toHaveBeenCalled()
    back.mockImplementationOnce(() => {
      expect(list.organizations()).toStrictEqual([
        { id: 'org-1', name: 'Example' },
      ])
    })

    await submitDialog()

    expect(list.queryFn).toHaveBeenCalledOnce()
    expect(back).toHaveBeenCalledOnce()
  } finally {
    list.dispose()
  }
})

test('keeps the modal open and the organization list intact when creation fails', async () => {
  vi.mocked(createOrgAction).mockResolvedValue({
    success: false,
    message: 'Too many requests',
  })
  const list = observeOrganizations()

  try {
    await submitDialog()

    expect(notifyError).toHaveBeenCalledExactlyOnceWith('Too many requests')
    expect(list.queryFn).not.toHaveBeenCalled()
    expect(list.organizations()).toStrictEqual([])
    expect(back).not.toHaveBeenCalled()
  } finally {
    list.dispose()
  }
})

test('keeps the modal open when the action rejects', async () => {
  vi.mocked(createOrgAction).mockRejectedValueOnce(new Error('Connection lost'))
  const client = new QueryClient()
  const invalidate = vi.spyOn(client, 'invalidateQueries')
  vi.mocked(useQueryClient).mockReturnValueOnce(client)

  await submitDialog()

  expect(notifyError).toHaveBeenCalledExactlyOnceWith('Something went wrong')
  expect(notifySuccess).not.toHaveBeenCalled()
  expect(invalidate).not.toHaveBeenCalled()
  expect(back).not.toHaveBeenCalled()
})

test('closes the modal after successful creation even if refreshing the list rejects', async () => {
  vi.mocked(createOrgAction).mockResolvedValueOnce({
    success: true,
    message: 'Organization created',
  })
  const client = new QueryClient()
  vi.spyOn(client, 'invalidateQueries').mockRejectedValueOnce(
    new Error('Cache unavailable'),
  )
  vi.mocked(useQueryClient).mockReturnValueOnce(client)

  await submitDialog()

  expect(notifySuccess).toHaveBeenCalledExactlyOnceWith('Organization created')
  expect(notifyWarning).toHaveBeenCalledExactlyOnceWith(
    'Could not refresh the organization list',
  )
  expect(notifyError).not.toHaveBeenCalled()
  expect(back).toHaveBeenCalledOnce()
})
