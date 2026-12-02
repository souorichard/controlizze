import type { ComponentProps } from 'react'
import {
  ListItem,
  ListItemCell,
  ListItemContent,
  ListItemIcon,
  ListItemLeading,
} from '../list'
import { Skeleton } from '../ui/skeleton'

interface TransactionListItemSkeletonProps extends ComponentProps<'div'> {
  showActions?: boolean
}

export function TransactionListItemSkeleton({
  showActions = false,
  ...props
}: TransactionListItemSkeletonProps) {
  return (
    <ListItem {...props}>
      <ListItemLeading>
        <ListItemIcon>
          <Skeleton className="size-4 rounded-sm" />
        </ListItemIcon>

        <ListItemContent className="space-y-1">
          <Skeleton className="h-4 w-40 max-w-full" />

          <Skeleton className="h-3 w-20 lg:hidden" />

          <Skeleton className="hidden h-3 w-56 max-w-full lg:block" />
        </ListItemContent>
      </ListItemLeading>

      <ListItemCell className="hidden w-32 lg:block">
        <Skeleton className="h-4 w-24" />
      </ListItemCell>

      <ListItemCell className="hidden w-50 items-center gap-2 md:flex">
        <Skeleton className="size-2 shrink-0 rounded-full" />
        <Skeleton className="h-4 w-28" />
      </ListItemCell>

      <ListItemCell className="hidden w-32 md:block">
        <Skeleton className="h-5 w-16 rounded-full" />
      </ListItemCell>

      <ListItemCell className="min-w-24 flex justify-end">
        <Skeleton className="h-4 w-20" />
      </ListItemCell>

      {showActions && (
        <ListItemCell className="w-8 shrink-0">
          <Skeleton className="size-8 rounded-md" />
        </ListItemCell>
      )}
    </ListItem>
  )
}
