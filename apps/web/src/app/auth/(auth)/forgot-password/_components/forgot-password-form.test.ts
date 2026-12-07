import { toast } from 'sonner'
import { beforeEach, expect, test, vi } from 'vitest'
import { requestPasswordRecoverAction } from '../actions'
import type { ForgotPasswordData } from '../schemas'
import { ForgotPasswordForm } from './forgot-password-form'

const { handleSubmit, reset } = vi.hoisted(() => ({
  handleSubmit:
    vi.fn<(submit: (values: ForgotPasswordData) => Promise<void>) => void>(),
  reset: vi.fn(),
}))

vi.mock('../actions', () => ({ requestPasswordRecoverAction: vi.fn() }))
vi.mock('react-hook-form', () => ({
  useForm: () => ({
    handleSubmit,
    register: () => ({}),
    reset,
    formState: { errors: {}, isDirty: true, isSubmitting: false },
  }),
}))
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }))

const values: ForgotPasswordData = { email: 'example@example.test' }

beforeEach(() => {
  vi.clearAllMocks()
})

test('keeps the submitted data and displays the error when the action fails', async () => {
  vi.mocked(requestPasswordRecoverAction)
    .mockRejectedValueOnce(new Error('Connection lost'))
    .mockResolvedValueOnce({ success: false, message: 'Request declined' })

  ForgotPasswordForm()
  const [submit] = handleSubmit.mock.calls[0]

  await submit(values)
  await submit(values)

  expect(vi.mocked(toast.error).mock.calls).toEqual([
    ['Something went wrong'],
    ['Request declined'],
  ])
  expect(requestPasswordRecoverAction).toHaveBeenCalledTimes(2)
  expect(vi.mocked(requestPasswordRecoverAction).mock.calls[0]).toEqual(
    vi.mocked(requestPasswordRecoverAction).mock.calls[1],
  )
  expect(reset).not.toHaveBeenCalled()
  expect(toast.success).not.toHaveBeenCalled()
})
