import { isValidElement } from 'react'
import { beforeEach, expect, test, vi } from 'vitest'
import { signInWithGoogleAction } from '../actions'
import { SocialLogins } from './social-logins'

const { push, notifyError } = vi.hoisted(() => ({
  push: vi.fn(),
  notifyError: vi.fn(),
}))

vi.mock('../actions', () => ({ signInWithGoogleAction: vi.fn() }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }))
vi.mock('sonner', () => ({ toast: { error: notifyError } }))

beforeEach(() => {
  vi.clearAllMocks()
})

async function submit() {
  const form: unknown = SocialLogins().props.children
  if (!isValidElement<{ action: () => Promise<void> }>(form)) {
    throw new Error('Expected the Google sign-in form')
  }
  await form.props.action()
}

test('shows an error and stays on the page when the action rejects', async () => {
  vi.mocked(signInWithGoogleAction).mockRejectedValueOnce(
    new Error('Connection lost'),
  )

  await submit()

  expect(notifyError).toHaveBeenCalledExactlyOnceWith('Something went wrong')
  expect(push).not.toHaveBeenCalled()
})

test.each([
  'https://accounts.google.com/o/oauth2/v2/auth?state=test',
  'https://web.example.test/auth/sign-in?notice=sign-in-failed',
])('navigates to the destination returned by the server', async (destination) => {
  vi.mocked(signInWithGoogleAction).mockResolvedValueOnce(destination)

  await submit()

  expect(push).toHaveBeenCalledExactlyOnceWith(destination)
  expect(notifyError).not.toHaveBeenCalled()
})
