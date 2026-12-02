import type { CreateEmailOptions, CreateEmailResponse } from 'resend'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { sendInviteEmail } from '../../lib/mail/send-invite-email.ts'
import { sendRecoverPasswordEmail } from '../../lib/mail/send-recover-password-email.ts'
import { sendVerifyEmailEmail } from '../../lib/mail/send-verify-email-email.ts'

const { send } = vi.hoisted(() => ({
  send: vi.fn<(options: CreateEmailOptions) => Promise<CreateEmailResponse>>(),
}))

vi.mock('resend', () => ({
  Resend: class {
    emails = { send }
  },
}))

vi.mock('../../env.ts', () => ({
  env: {
    RESEND_API_KEY: 'test-resend-key',
    RESEND_FROM_EMAIL: 'notifications@example.com',
    WEB_URL: 'https://controlizze.example',
  },
}))

const to = 'recipient@example.com'
const code = 'abc&"><def'
const userName = '<img src="x"> & O\'Neil'
const safeName = '&lt;img src=&quot;x&quot;&gt; &amp; O&#39;Neil'
const sensitiveProviderMessage =
  'test-resend-key recipient@example.com https://example.com/?code=private-token'

beforeEach(() => {
  send.mockReset().mockResolvedValue({
    data: { id: 'provider-message-id' },
    error: null,
    headers: null,
  })
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
})

afterEach(() => {
  vi.restoreAllMocks()
})

it('uses the configured sender and escapes all dynamic fields in the invite HTML', async () => {
  const orgName = '"><a href="https://example.com">R&D</a>'
  const role = '<admin>'

  await expect(
    sendInviteEmail({ to, code, orgName, authorName: userName, role }),
  ).resolves.toBe(true)

  expect(send).toHaveBeenCalledOnce()
  const [message] = send.mock.calls[0]
  expect(message.from).toBe('Controlizze <notifications@example.com>')
  expect(message.to).toBe(to)
  expect(message.subject).toBe(`You've been invited to join ${orgName}`)
  expect(message.html).toContain(
    '&quot;&gt;&lt;a href=&quot;https://example.com&quot;&gt;R&amp;D&lt;/a&gt;',
  )
  expect(message.html).toContain(safeName)
  expect(message.html).toContain('&lt;admin&gt;')
  expect(message.html).toContain(
    'href="https://controlizze.example/invites?code=abc%26%22%3E%3Cdef"',
  )
  expect(message.html).not.toContain(orgName)
  expect(message.html).not.toContain(userName)
  expect(console.error).not.toHaveBeenCalled()
})

it.each([
  [sendRecoverPasswordEmail, '/auth/forgot-password/reset'],
  [sendVerifyEmailEmail, '/auth/verify-email'],
] as const)('escapes account names and encodes codes for the %s template', async (sendMessage, path) => {
  await expect(sendMessage({ to, code, userName })).resolves.toBe(true)

  expect(send).toHaveBeenCalledOnce()
  const [message] = send.mock.calls[0]
  expect(message.html).toContain(`Hi ${safeName},`)
  expect(message.html).not.toContain(userName)
  expect(message.html).toContain(
    `href="https://controlizze.example${path}?code=abc%26%22%3E%3Cdef"`,
  )
})

it('states the one-hour lifetime in the verification email', async () => {
  await sendVerifyEmailEmail({ to, code, userName })

  expect(send).toHaveBeenCalledOnce()
  const [message] = send.mock.calls[0]
  expect(message.html).toContain(
    'This link expires in <strong>1 hour</strong>.',
  )
})

it('reports a returned provider rejection with a sanitized log and makes one attempt', async () => {
  send.mockResolvedValue({
    data: null,
    error: {
      name: 'invalid_api_key',
      statusCode: 401,
      message: sensitiveProviderMessage,
    },
    headers: null,
  })

  await expect(sendRecoverPasswordEmail({ to, code, userName })).resolves.toBe(
    false,
  )

  expect(send).toHaveBeenCalledOnce()
  expect(console.error).toHaveBeenCalledExactlyOnceWith(
    'Email delivery failed',
    {
      type: 'password_recovery',
      reason: 'provider_rejected',
    },
  )
})

it('reports an exception without logging its contents or retrying', async () => {
  send.mockRejectedValue(new Error(sensitiveProviderMessage))

  await expect(sendVerifyEmailEmail({ to, code, userName })).resolves.toBe(
    false,
  )

  expect(send).toHaveBeenCalledOnce()
  expect(console.error).toHaveBeenCalledExactlyOnceWith(
    'Email delivery failed',
    {
      type: 'email_verification',
      reason: 'provider_exception',
    },
  )
})

it('requires a message ID for successful acceptance', async () => {
  send.mockResolvedValue({ data: { id: '' }, error: null, headers: null })

  await expect(
    sendVerifyEmailEmail({ to, code, userName: null }),
  ).resolves.toBe(false)

  expect(send).toHaveBeenCalledOnce()
  expect(console.error).toHaveBeenCalledExactlyOnceWith(
    'Email delivery failed',
    {
      type: 'email_verification',
      reason: 'missing_message_id',
    },
  )
})
