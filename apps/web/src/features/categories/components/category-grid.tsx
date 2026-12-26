import { cn } from 'cn'
import {
  ArrowDownLeft,
  ArrowUpRight,
  CircleAlert,
  RefreshCw,
  SearchX,
  Tags,
} from 'lucide-react'
import type { ComponentProps } from 'react'
import { Badge } from '@/components/badge'
import { Card, CardContent } from '@/components/card'
import {
  CategoryCard,
  CategoryCardContent,
  CategoryCardDescription,
  CategoryCardFooter,
  CategoryCardHeader,
  CategoryCardIndicator,
  CategoryCardStat,
  CategoryCardStats,
  CategoryCardTitle,
  CategoryCardValue,
} from '@/components/category-card/category-card'
import { CategoryCardSkeleton } from '@/components/category-card/category-card-skeleton'
import {
  ContentState,
  ContentStateContent,
  ContentStateIcon,
  ContentStateMessage,
} from '@/components/content-state'
import { Button } from '@/components/ui/button'
import type { Category } from '@/interfaces/category'
import { CategoryActions } from './category-actions'

interface CategoryGridProps extends ComponentProps<'div'> {
  canManageCategories: boolean
  currentUserId: string
  categories: Category[] | undefined
  isLoading?: boolean
  isError?: boolean
  hasActiveFilters?: boolean
  skeletonCount?: number
  onRetry?: () => void
  isRetrying?: boolean
}

export function CategoryGrid({
  canManageCategories,
  currentUserId,
  categories,
  isLoading,
  isError,
  hasActiveFilters = false,
  skeletonCount = 12,
  onRetry,
  isRetrying,
  className,
  ...props
}: CategoryGridProps) {
  const isEmpty = !isLoading && categories?.length === 0

  if (isError) {
    return (
      <Card>
        <CardContent flush>
          <ContentState>
            <ContentStateContent>
              <ContentStateIcon variant="danger">
                <CircleAlert />
              </ContentStateIcon>

              <ContentStateMessage>Something went wrong</ContentStateMessage>
            </ContentStateContent>
            {onRetry && (
              <Button
                size="sm"
                variant="ghost"
                onClick={onRetry}
                disabled={isRetrying}
              >
                <RefreshCw className="size-3.5" /> Try again
              </Button>
            )}
          </ContentState>
        </CardContent>
      </Card>
    )
  }

  if (isEmpty) {
    return (
      <Card>
        <CardContent flush>
          <ContentState>
            <ContentStateContent>
              <ContentStateIcon>
                {hasActiveFilters ? <SearchX /> : <Tags />}
              </ContentStateIcon>

              <ContentStateMessage>
                {hasActiveFilters ? 'No categories found' : 'No categories yet'}
              </ContentStateMessage>
            </ContentStateContent>
          </ContentState>
        </CardContent>
      </Card>
    )
  }

  return (
    <div
      className={cn(
        'grid gap-4 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4',
        className,
      )}
      {...props}
    >
      {isLoading
        ? Array.from({ length: skeletonCount }, (_, index) => (
            <CategoryCardSkeleton
              // biome-ignore lint/suspicious/noArrayIndexKey: Loading placeholders have no item identity.
              key={index}
              showActions={canManageCategories}
            />
          ))
        : categories?.map((category) => (
            <CategoryCard key={category.id}>
              <CategoryCardHeader>
                <CategoryCardIndicator
                  style={{ backgroundColor: category.color }}
                />
                <CategoryCardTitle>{category.name}</CategoryCardTitle>

                {canManageCategories && (
                  <CategoryActions
                    author={category.owner}
                    currentUserId={currentUserId}
                    categoryId={category.id}
                  />
                )}
              </CategoryCardHeader>

              <CategoryCardContent>
                <CategoryCardDescription>
                  <CategoryCardValue>
                    {category.transactionsCount}
                  </CategoryCardValue>
                  {category.transactionsCount === 1
                    ? 'transaction'
                    : 'transactions'}
                </CategoryCardDescription>
              </CategoryCardContent>

              <CategoryCardFooter>
                <CategoryCardStats>
                  <CategoryCardStat>
                    <ArrowUpRight className="text-success" />
                    {category.incomesCount}
                    <span className="sr-only">Income transactions</span>
                  </CategoryCardStat>

                  <span
                    aria-hidden="true"
                    className="size-1 shrink-0 rounded-full bg-muted-foreground/40"
                  />

                  <CategoryCardStat>
                    <ArrowDownLeft className="text-danger" />
                    {category.expensesCount}
                    <span className="sr-only">Expense transactions</span>
                  </CategoryCardStat>
                </CategoryCardStats>

                {category.isLastUsed && (
                  <Badge variant="info" className="ml-auto">
                    Last used
                  </Badge>
                )}
              </CategoryCardFooter>
            </CategoryCard>
          ))}
    </div>
  )
}
