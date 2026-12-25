import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import {
  ContainerContent,
  ContainerContentDescription,
  ContainerContentHeader,
  ContainerContentHeading,
  ContainerContentTitle,
} from '@/components/container'
import { CategoryForm } from '@/features/categories/components/category-form'
import { getCategoryForEdit } from '@/features/categories/get-category-for-edit'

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

  const category = await getCategoryForEdit(org, categoryId)
  if (!category) notFound()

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
