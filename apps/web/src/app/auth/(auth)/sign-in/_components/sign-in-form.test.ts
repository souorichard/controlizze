import { toast } from 'sonner'
import { beforeEach, expect, test, vi } from 'vitest'
import { signIn } from '../actions'
import type { SignInData } from '../schemas'
import { SignInForm } from './sign-in-form'

const { handleSubmit, reset, replace, push } = vi.hoisted(() => ({
  handleSubmit:
    vi.fn<(submit: (values: SignInData) => Promise<void>) => void>(),
  reset: vi.fn(),
  replace: vi.fn(),
  push: vi.fn(),
}))

vi.mock('../actions', () => ({ signIn: vi.fn() }))
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace, push }),
  useSearchParams: () => new URLSearchParams(),
}))
vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react')>()),
  useState: (initial: unknown) => [initial, vi.fn()],
}))
vi.mock('react-hook-form', () => ({
  useForm: () => ({
    handleSubmit,
    register: () => ({}),
    reset,
    formState: { errors: {}, isDirty: true, isSubmitting: false },
  }),
}))
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }))

const values: SignInData = {
  email: 'example@example.test',
  password: 'example-password',
}

beforeEach(() => {
  vi.clearAllMocks()
})

test('keeps the submitted data and displays the error when the action fails', async () => {
  vi.mocked(signIn)
    .mockRejectedValueOnce(new Error('Connection lost'))
    .mockResolvedValueOnce({ success: false, message: 'Request declined' })

  SignInForm()
  const [submit] = handleSubmit.mock.calls[0]

  await submit(values)
  await submit(values)

  expect(vi.mocked(toast.error).mock.calls).toEqual([
    ['Something went wrong'],
    ['Request declined'],
  ])
  expect(signIn).toHaveBeenCalledTimes(2)
  expect(vi.mocked(signIn).mock.calls[0]).toEqual(
    vi.mocked(signIn).mock.calls[1],
  )
  expect(reset).not.toHaveBeenCalled()
  expect(toast.success).not.toHaveBeenCalled()
  expect(replace).not.toHaveBeenCalled()
  expect(push).not.toHaveBeenCalled()
})

test('navigates to email verification only for the expected result', async () => {
  vi.mocked(signIn).mockResolvedValueOnce({
    success: false,
    status: 403,
    message: 'Email verification is required',
  })

  SignInForm()
  const [submit] = handleSubmit.mock.calls[0]
  await submit(values)

  expect(push).toHaveBeenCalledExactlyOnceWith('/auth/verify-email?required=1')
  expect(replace).not.toHaveBeenCalled()
  expect(reset).not.toHaveBeenCalled()
  expect(toast.error).not.toHaveBeenCalled()
})
