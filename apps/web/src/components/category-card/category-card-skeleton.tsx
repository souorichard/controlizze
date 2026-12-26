import { Skeleton } from '../ui/skeleton'
import {
  CategoryCard,
  CategoryCardContent,
  CategoryCardFooter,
  CategoryCardHeader,
  CategoryCardStats,
} from './category-card'

export function CategoryCardSkeleton({
  showActions = true,
}: {
  showActions?: boolean
}) {
  return (
    <CategoryCard aria-hidden="true">
      <CategoryCardHeader>
        <Skeleton className="size-2 shrink-0 rounded-full" />
        <Skeleton className="h-4 w-28 min-w-0" />
        {showActions && <Skeleton className="ml-auto size-7 shrink-0" />}
      </CategoryCardHeader>

      <CategoryCardContent>
        <div className="flex h-8 items-end gap-1 pb-1">
          <Skeleton className="h-6 w-8" />
          <Skeleton className="h-3 w-20" />
        </div>
      </CategoryCardContent>

      <CategoryCardFooter>
        <CategoryCardStats>
          <div className="flex items-center gap-1.5">
            <Skeleton className="size-3.5 rounded-sm" />
            <Skeleton className="h-3 w-4" />
          </div>

          <Skeleton className="size-1 shrink-0 rounded-full" />

          <div className="flex items-center gap-1.5">
            <Skeleton className="size-3.5 rounded-sm" />
            <Skeleton className="h-3 w-4" />
          </div>
        </CategoryCardStats>
      </CategoryCardFooter>
    </CategoryCard>
  )
}
