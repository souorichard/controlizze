import { expect, test, vi } from 'vitest'
import { requestPasswordRecover } from '@/http/auth/request-password-recover'
import { requestPasswordRecoverAction } from './actions'

vi.mock('@/http/auth/request-password-recover', () => ({
  requestPasswordRecover: vi.fn().mockResolvedValue(undefined),
}))

test('gives uniform instructions after the API accepts a recovery request', async () => {
  const email = 'john@example.test'

  await expect(requestPasswordRecoverAction({ email })).resolves.toStrictEqual({
    success: true,
    message:
      'If an account exists for this email, check your inbox for password reset instructions.',
  })
  expect(requestPasswordRecover).toHaveBeenCalledExactlyOnceWith({ email })
})
