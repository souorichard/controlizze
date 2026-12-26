import { type ComponentProps, createElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test, vi } from 'vitest'
import { RecurrenceActions } from './recurrence-actions'

vi.mock('@tanstack/react-query', () => ({ useQueryClient: vi.fn() }))
vi.mock('@/hooks/use-org', () => ({ useOrg: () => 'studio' }))
vi.mock('../actions', () => ({
  deleteRecurrenceAction: vi.fn(),
  updateRecurrenceStatusAction: vi.fn(),
}))
vi.mock('next/link', () => ({
  default: (props: ComponentProps<'a'>) => createElement('a', props),
}))
vi.mock('@/components/ui/tooltip', () => {
  const children = ({ children }: { children: ReactNode }) => children
  return {
    Tooltip: children,
    TooltipTrigger: children,
    TooltipContent: () => null,
  }
})
vi.mock('@/components/ui/dropdown-menu', () => {
  const children = ({ children }: { children: ReactNode }) => children
  return {
    DropdownMenu: children,
    DropdownMenuTrigger: children,
    DropdownMenuLabel: children,
    DropdownMenuContent: ({
      children,
      className,
    }: {
      children: ReactNode
      className: string
    }) => createElement('div', { role: 'menu', className }, children),
    DropdownMenuItem: ({ children }: { children: ReactNode }) =>
      createElement('div', { role: 'menuitem' }, children),
    DropdownMenuSeparator: () => createElement('hr'),
  }
})

test.each([
  {
    status: 'active',
    ended: false,
    items: ['Edit', 'Pause', 'Cancel', 'Delete'],
  },
  {
    status: 'paused',
    ended: false,
    items: ['Edit', 'Resume', 'Cancel', 'Delete'],
  },
  { status: 'canceled', ended: false, items: ['Edit', 'Reactivate', 'Delete'] },
  { status: 'active', ended: true, items: ['Edit', 'Delete'] },
] as const)('keeps the approved recurrence menu for $status, ended=$ended', ({
  status,
  ended,
  items,
}) => {
  const html = renderToStaticMarkup(
    createElement(RecurrenceActions, {
      recurrenceId: 'monthly-office',
      recurrenceStatus: status,
      isScheduleEnded: ended,
      author: { id: 'current', name: 'Morgan Lee', avatarUrl: null },
      currentUserId: 'current',
    }),
  )
  const menu = html.slice(html.indexOf('role="menu"'))
  const visibleItems = Array.from(
    menu.matchAll(/role="menuitem">([\s\S]*?)<\/div>/g),
    ([, item]) => item.replace(/<[^>]+>/g, ''),
  )

  expect(visibleItems).toEqual(items)
  expect(menu.slice(0, menu.indexOf('role="menuitem"'))).toContain('Created by')
  expect(menu).toContain('w-56')
  expect(menu.match(/<hr\/?\s*>/g)).toHaveLength(ended ? 2 : 3)
  expect(menu).not.toMatch(/<hr\/?\s*>\s*<hr/)
})
