'use client'

import { useQuery } from '@tanstack/react-query'
import {
  ArrowDownLeft,
  ArrowUpRight,
  CircleAlert,
  EllipsisVertical,
} from 'lucide-react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import {
  CategoryCard,
  CategoryCardContent,
  CategoryCardDescription,
  CategoryCardFooter,
  CategoryCardHeader,
  CategoryCardIndicator,
  CategoryCardStat,
  CategoryCardTitle,
  CategoryCardValue,
} from '@/components/category-card/category-card'
import {
  ContentState,
  ContentStateContent,
  ContentStateIcon,
  ContentStateMessage,
} from '@/components/content-state'
import { Button } from '@/components/ui/button'
import { useOrg } from '@/hooks/use-org'
import { getCategoryFilters } from '@/utils/filters'
import { getCategoriesAction } from '../actions'

export function CategoriesGrid() {
  const org = useOrg()
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const filters = getCategoryFilters(searchParams)

  const { data, isLoading, isError } = useQuery({
    queryKey: ['categories', org],
    queryFn: () => getCategoriesAction(org, filters),
  })

  const isEmpty = !isLoading && !isError && data?.categories.length === 0

  return (
    <div className="grid items-center gap-4 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
      {isLoading ? (
        <ContentState className="h-62.5">
          <ContentStateContent>
            <ContentStateIcon variant="danger">
              <CircleAlert />
            </ContentStateIcon>

            <ContentStateMessage>Something went wrong</ContentStateMessage>
          </ContentStateContent>
        </ContentState>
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
        data?.categories.map((category) => (
          <CategoryCard key={category.id}>
            <CategoryCardHeader className="gap-2">
              <CategoryCardIndicator
                style={{ backgroundColor: category.color }}
              />
              <CategoryCardTitle>{category.name}</CategoryCardTitle>

              <Button
                size="icon"
                variant="ghost"
                aria-label="Category actions"
                className="ml-auto size-7 transition-opacity md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 md:aria-expanded:opacity-100"
              >
                <EllipsisVertical className="size-3.5" />
              </Button>
            </CategoryCardHeader>

            <CategoryCardContent>
              <CategoryCardDescription>
                <CategoryCardValue>12</CategoryCardValue> transactions
              </CategoryCardDescription>
            </CategoryCardContent>

            <CategoryCardFooter>
              <div className="flex items-center gap-4">
                <CategoryCardStat>
                  <ArrowUpRight className="text-success" /> 4
                </CategoryCardStat>

                <CategoryCardStat>
                  <ArrowDownLeft className="text-danger" /> 8
                </CategoryCardStat>
              </div>

              <p className="ml-auto text-xs text-muted-foreground">
                Last used Aug 4
              </p>
            </CategoryCardFooter>
          </CategoryCard>
        ))
      )}
    </div>
  )
}
