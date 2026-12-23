import type { Metadata } from 'next'
import {
  ContainerContent,
  ContainerContentDescription,
  ContainerContentHeader,
  ContainerContentHeading,
  ContainerContentTitle,
} from '@/components/container'
import { CategoryForm } from '@/features/categories/components/category-form'
import { getCategory } from '@/http/categories/get-category'

export const metadata: Metadata = {
  title: 'Edit category',
}

interface EditCategoryPageProps {
  params: Promise<{
    slug: string
    categoryId: string
  }>
}

export default async function EditCategoryPage({
  params,
}: EditCategoryPageProps) {
  const { slug: org, categoryId } = await params

  const { category } = await getCategory({
    org,
    categoryId,
  })

  return (
    <ContainerContent reduced>
      <ContainerContentHeader>
        <ContainerContentHeading>
          <ContainerContentTitle>Edit category</ContainerContentTitle>

          <ContainerContentDescription>
            Update your category name and color
          </ContainerContentDescription>
        </ContainerContentHeading>
      </ContainerContentHeader>

      <CategoryForm category={category} />
    </ContainerContent>
  )
}
