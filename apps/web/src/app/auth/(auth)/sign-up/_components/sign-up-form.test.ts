import { toast } from 'sonner'
import { beforeEach, expect, test, vi } from 'vitest'
import { signUp } from '../actions'
import type { SignUpData } from '../schemas'
import { SignUpForm } from './sign-up-form'

const { handleSubmit, reset, replace } = vi.hoisted(() => ({
  handleSubmit:
    vi.fn<(submit: (values: SignUpData) => Promise<void>) => void>(),
  reset: vi.fn(),
  replace: vi.fn(),
}))

vi.mock('../actions', () => ({ signUp: vi.fn() }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace }) }))
vi.mock('react-hook-form', () => ({
  useForm: () => ({
    handleSubmit,
    register: () => ({}),
    reset,
    formState: { errors: {}, isDirty: true, isSubmitting: false },
  }),
}))
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }))

const values: SignUpData = {
  name: 'Example',
  email: 'example@example.test',
  password: 'example-password',
  confirmPassword: 'example-password',
}

beforeEach(() => {
  vi.clearAllMocks()
})

test('keeps the submitted data and displays the error when the action fails', async () => {
  vi.mocked(signUp)
    .mockRejectedValueOnce(new Error('Connection lost'))
    .mockResolvedValueOnce({ success: false, message: 'Request declined' })

  SignUpForm()
  const [submit] = handleSubmit.mock.calls[0]

  await submit(values)
  await submit(values)

  expect(vi.mocked(toast.error).mock.calls).toEqual([
    ['Something went wrong'],
    ['Request declined'],
  ])
  expect(signUp).toHaveBeenCalledTimes(2)
  expect(vi.mocked(signUp).mock.calls[0]).toEqual(
    vi.mocked(signUp).mock.calls[1],
  )
  expect(reset).not.toHaveBeenCalled()
  expect(toast.success).not.toHaveBeenCalled()
  expect(replace).not.toHaveBeenCalled()
})
