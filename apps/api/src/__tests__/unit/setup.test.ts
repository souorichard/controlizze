import { expect, it, vi } from 'vitest'
import { emails } from '../../lib/mail/index.ts'

it('mocks each method on the email integration', () => {
  expect(vi.isMockFunction(emails.sendInviteEmail)).toBe(true)
  expect(vi.isMockFunction(emails.sendRecoverPasswordEmail)).toBe(true)
  expect(vi.isMockFunction(emails.sendVerifyEmailEmail)).toBe(true)
})

it('blocks fetch unless a test supplies its own mock', async () => {
  expect(vi.isMockFunction(fetch)).toBe(true)
  await expect(fetch('')).rejects.toThrow('External fetch is disabled')
})
