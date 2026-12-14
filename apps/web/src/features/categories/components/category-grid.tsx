import { ArrowDownLeft, ArrowUpRight, CircleAlert } from 'lucide-react'
import type { ComponentProps } from 'react'
import { Badge } from '@/components/badge'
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
import type { Category } from '@/interfaces/category'
import { CategoryActions } from './category-actions'

interface CategoryGridProps extends ComponentProps<'div'> {
  categories: Category[] | undefined
  isLoading?: boolean
  isError?: boolean
}

export function CategoryGrid({
  categories,
  isLoading,
  isError,
  ...props
}: CategoryGridProps) {
  const isEmpty = !isLoading && !isError && categories?.length === 0

  return (
    <div
      className="grid gap-4 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4"
      aria-busy={isLoading}
    >
      {isLoading ? (
        Array.from({ length: 10 }, (_, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: Loading placeholders have no item identity.
          <CategoryCardSkeleton key={index} />
        ))
      ) : isError ? (
        <ContentState className="h-62.5">
          <ContentStateContent>
            <ContentStateIcon variant="danger">
              <CircleAlert />
            </ContentStateIcon>

            <ContentStateMessage>Something went wrong</ContentStateMessage>
          </ContentStateContent>
        </ContentState>
      ) : isEmpty ? (
        <ContentState className="h-62.5">
          <ContentStateContent>
            <ContentStateIcon>
              <CircleAlert />
            </ContentStateIcon>

            <ContentStateMessage>No transactions yet</ContentStateMessage>
          </ContentStateContent>
        </ContentState>
      ) : (
        categories?.map((category) => (
          <CategoryCard key={category.id}>
            <CategoryCardHeader>
              <CategoryCardIndicator
                style={{ backgroundColor: category.color }}
              />
              <CategoryCardTitle>{category.name}</CategoryCardTitle>

              <CategoryActions categoryId={category.id} />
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
                  <span className="sr-only">Incomes transactions</span>
                </CategoryCardStat>

                <span
                  aria-hidden="true"
                  className="size-1 shrink-0 rounded-full bg-muted-foreground"
                />

                <CategoryCardStat>
                  <ArrowDownLeft className="text-danger" />
                  {category.expensesCount}
                  <span className="sr-only">Expenses transactions</span>
                </CategoryCardStat>
              </CategoryCardStats>

              {category.isLastUsed && (
                <Badge variant="info" className="ml-auto">
                  Last used
                </Badge>
              )}
            </CategoryCardFooter>
          </CategoryCard>
        ))
      )}
    </div>
  )
}
