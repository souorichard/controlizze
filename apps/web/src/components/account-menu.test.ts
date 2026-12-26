import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, expect, test, vi } from 'vitest'
import { AccountMenu } from './account-menu'
import { AvatarImage } from './ui/avatar'

vi.mock('./ui/avatar', async (importOriginal) => {
  const avatar = await importOriginal<typeof import('./ui/avatar')>()
  return { ...avatar, AvatarImage: vi.fn(avatar.AvatarImage) }
})

const user = {
  id: 'user-id',
  name: 'Morgan Lee',
  email: 'morgan@example.test',
  avatarUrl: null,
}

beforeEach(() => {
  vi.clearAllMocks()
})

test('renders a labeled native button with a visible focus style and avatar initials', () => {
  const markup = renderToStaticMarkup(
    createElement(AccountMenu, { user, organizationLinks: [] }),
  )

  const trigger = markup.match(
    /<button\b[^>]*aria-label="Account menu"[^>]*>/,
  )?.[0]
  expect(trigger).toContain('type="button"')
  expect(trigger).toContain('aria-haspopup="menu"')
  expect(trigger).toContain('focus-visible:ring-2')
  expect(trigger).not.toContain('tabindex=')
  expect(markup).toMatch(/data-slot="avatar-fallback"[^>]*>ML<\/span>/)
})

test('passes the photo to Radix while retaining the initials fallback', () => {
  const avatarUrl = 'https://example.test/morgan.png'
  const markup = renderToStaticMarkup(
    createElement(AccountMenu, {
      user: { ...user, avatarUrl },
      organizationLinks: [],
    }),
  )

  expect(vi.mocked(AvatarImage).mock.calls[0]?.[0]).toMatchObject({
    src: avatarUrl,
    alt: '',
  })
  expect(markup).toMatch(/data-slot="avatar-fallback"[^>]*>ML<\/span>/)
})

test.each([
  null,
  '',
  '   ',
  '---',
])('renders the neutral avatar icon when the name is %j', (name) => {
  const markup = renderToStaticMarkup(
    createElement(AccountMenu, {
      user: { ...user, name },
      organizationLinks: [],
    }),
  )

  expect(markup).toContain('aria-label="Account menu"')
  expect(markup).toContain('lucide-user-round')
  expect(markup).not.toContain('>UU</span>')
})
