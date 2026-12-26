import { type ComponentProps, createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test, vi } from 'vitest'
import { DropdownAuthorHeader } from './dropdown-author-header'

vi.mock('./ui/dropdown-menu', () => ({
  DropdownMenuLabel: (props: ComponentProps<'div'>) =>
    createElement('div', { 'data-slot': 'dropdown-menu-label', ...props }),
  DropdownMenuSeparator: () => createElement('hr'),
}))

const currentUserId = 'current-user'
const author = { id: currentUserId, name: 'Morgan Lee', avatarUrl: null }

test('renders the author and their initials in a non-interactive label followed by a separator', () => {
  const html = renderToStaticMarkup(
    createElement(DropdownAuthorHeader, { author, currentUserId }),
  )

  expect(html).toContain('Created by')
  expect(html).toContain('Morgan Lee')
  expect(html).toContain('>(You)</span>')
  expect(html).toMatch(/data-slot="avatar-fallback"[^>]*>ML<\/span>/)
  expect(html).toContain('gap-3')
  expect(html).toMatch(/<\/div><hr\/?>(?:\s*)$/)
  expect(html).not.toMatch(/<a\b|<button\b|tabindex=|role="menuitem"/i)
  expect(html).not.toContain(currentUserId)
})

test('preserves the full author name and keeps the You label outside the truncated span', () => {
  const name =
    'Morgan Lee with an exceptionally long name for a narrow viewport'
  const html = renderToStaticMarkup(
    createElement(DropdownAuthorHeader, {
      author: { ...author, name },
      currentUserId,
    }),
  )

  expect(html).toContain(`title="${name}">${name}</span><span class="shrink-0`)
  expect(html).toContain('>(You)</span>')
  expect(html).toContain('class="truncate text-sm font-medium')
})

test.each([
  {
    author: { ...author, id: 'another-user', name: 'Jules Silva' },
    label: 'Jules Silva',
    initials: 'JS',
    isYou: false,
  },
  {
    author: { ...author, name: null },
    label: 'Unnamed user',
    initials: null,
    isYou: true,
  },
  {
    author: { ...author, id: 'another-user', name: '   ' },
    label: 'Unnamed user',
    initials: null,
    isYou: false,
  },
  { author: null, label: 'Author unavailable', initials: null, isYou: false },
])('shows $label and the matching author fallback', ({
  author,
  label,
  initials,
  isYou,
}) => {
  const html = renderToStaticMarkup(
    createElement(DropdownAuthorHeader, { author, currentUserId }),
  )

  expect(html).toContain(`>${label}</span>`)
  expect(html.includes('(You)')).toBe(isYou)
  if (initials) {
    expect(html).toContain(`>${initials}</span>`)
  } else {
    expect(html).toContain('lucide-user-round')
  }
})
