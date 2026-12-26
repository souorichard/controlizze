import { Children, isValidElement, type ReactNode } from 'react'
import { expect, test, vi } from 'vitest'
import {
  AlertDialogDescription,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { CategoryActions } from './category-actions'

vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react')>()),
  useState: (initial: unknown) => [initial, vi.fn()],
}))
vi.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({}),
}))
vi.mock('@/hooks/use-org', () => ({ useOrg: () => 'studio' }))
vi.mock('../actions', () => ({ deleteCategoryAction: vi.fn() }))

function descendants(root: ReactNode): React.ReactElement<{
  children?: ReactNode
}>[] {
  if (!isValidElement<{ children?: ReactNode }>(root)) return []
  return [root, ...Children.toArray(root.props.children).flatMap(descendants)]
}

test('explains that linked transactions and recurrences survive category deletion', () => {
  const elements = descendants(
    CategoryActions({
      author: null,
      categoryId: 'office',
      currentUserId: 'admin',
    }),
  )

  expect(
    elements.find(({ type }) => type === AlertDialogTitle)?.props.children,
  ).toBe('Delete category?')
  expect(
    elements.find(({ type }) => type === AlertDialogDescription)?.props
      .children,
  ).toBe(
    'This category will be permanently deleted. Linked transactions and recurrences will be preserved and become uncategorized. This action cannot be undone.',
  )
})
