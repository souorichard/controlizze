import { Plus } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import {
  ContainerContent,
  ContainerContentDescription,
  ContainerContentHeader,
  ContainerContentHeading,
  ContainerContentTitle,
} from '@/components/container'
import { Button } from '@/components/ui/button'
import { CategoryView } from '@/features/categories/components/category-view'
import { requireFinancialAccess } from '@/utils/auth'

export const metadata: Metadata = {
  title: 'Categories',
}

interface CategoriesPageProps {
  params: Promise<{
    slug: string
  }>
}

export default async function CategoriesPage({ params }: CategoriesPageProps) {
  const { slug: org } = await params
  const { membership, permissions } = await requireFinancialAccess(
    org,
    'Category',
  )
  const canCreate = permissions.can('create', 'Category')
  const canManageCategories = permissions.can('manage', 'Category')

  return (
    <ContainerContent>
      <ContainerContentHeader>
        <ContainerContentHeading>
          <ContainerContentTitle>Categories</ContainerContentTitle>

          <ContainerContentDescription>
            Organize your transactions by category
          </ContainerContentDescription>
        </ContainerContentHeading>

        {canCreate && (
          <>
            <Button size="icon" className="md:hidden" asChild>
              <Link href={`/orgs/${org}/categories/create`}>
                <Plus className="size-4" />
                <span className="sr-only">New Category</span>
              </Link>
            </Button>

            <Button className="hidden md:inline-flex" asChild>
              <Link href={`/orgs/${org}/categories/create`}>
                <Plus className="size-4" />
                <span>New Category</span>
              </Link>
            </Button>
          </>
        )}
      </ContainerContentHeader>

      <CategoryView
        canManageCategories={canManageCategories}
        currentUserId={membership.userId}
      />
    </ContainerContent>
  )
}
