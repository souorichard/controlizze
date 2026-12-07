import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { verifyEmailAction } from '../actions'
import { VerifyEmailWrapper } from './verify-email-wrapper'

const { runEffect, setStatus, push } = vi.hoisted(() => ({
  runEffect: vi.fn<(effect: () => void) => void>(),
  setStatus: vi.fn(),
  push: vi.fn(),
}))

vi.mock('../actions', () => ({ verifyEmailAction: vi.fn() }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }))
vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react')>()),
  useEffect: runEffect,
  useState: (initial: unknown) => [initial, setStatus],
}))

beforeEach(() => {
  vi.clearAllMocks()
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

function startVerification() {
  VerifyEmailWrapper({ code: 'test-code' })
  const [effect] = runEffect.mock.calls[0]
  effect()
}

test('leaves loading and stays on the page when the action rejects', async () => {
  vi.mocked(verifyEmailAction).mockRejectedValueOnce(
    new Error('Connection lost'),
  )
  startVerification()

  await vi.runAllTimersAsync()

  expect(setStatus).toHaveBeenCalledExactlyOnceWith({
    message: 'Something went wrong',
  })
  expect(push).not.toHaveBeenCalled()
})

test('keeps the verification message returned by the action', async () => {
  vi.mocked(verifyEmailAction).mockResolvedValueOnce({
    success: false,
    message: 'Invalid verification code',
  })
  startVerification()

  await vi.runAllTimersAsync()

  expect(setStatus).toHaveBeenCalledExactlyOnceWith({
    message: 'Invalid verification code',
  })
  expect(push).not.toHaveBeenCalled()
})

test('navigates after the existing delay when verification succeeds', async () => {
  vi.mocked(verifyEmailAction).mockResolvedValueOnce({ success: true })
  startVerification()

  await Promise.resolve()
  expect(setStatus).toHaveBeenCalledExactlyOnceWith('success')
  expect(push).not.toHaveBeenCalled()

  await vi.advanceTimersByTimeAsync(2000)
  expect(push).toHaveBeenCalledExactlyOnceWith('/auth/sign-in')
})
