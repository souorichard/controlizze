import { vi } from 'vitest'

vi.mock('../lib/mail/index.ts', () => ({
  emails: {
    sendInviteEmail: vi.fn(async () => true),
    sendRecoverPasswordEmail: vi.fn(),
    sendVerifyEmailEmail: vi.fn(),
  },
}))

vi.stubGlobal(
  'fetch',
  vi.fn(async () => {
    throw new Error(
      'External fetch is disabled in API tests. Mock the request.',
    )
  }),
)
