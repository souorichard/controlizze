import type { Metadata } from 'next'
import {
  ContainerContent,
  ContainerContentDescription,
  ContainerContentHeader,
  ContainerContentHeading,
  ContainerContentTitle,
} from '@/components/container'
import { CategoryForm } from '@/features/categories/components/category-form'
import { requireFinancialAccess } from '@/utils/auth'

export const metadata: Metadata = {
  title: 'Create category',
}

export default async function CreateCategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  await requireFinancialAccess(slug, 'Category', 'create')

  return (
    <ContainerContent reduced>
      <ContainerContentHeader>
        <ContainerContentHeading>
          <ContainerContentTitle>Create category</ContainerContentTitle>

          <ContainerContentDescription>
            Choose a name and color for your category
          </ContainerContentDescription>
        </ContainerContentHeading>
      </ContainerContentHeader>

      <CategoryForm />
    </ContainerContent>
  )
}
