import type { Metadata } from 'next'
import {
  ContainerContent,
  ContainerContentDescription,
  ContainerContentHeader,
  ContainerContentHeading,
  ContainerContentTitle,
} from '@/components/container'
import { CategoryForm } from '@/features/categories/components/category-form'

export const metadata: Metadata = {
  title: 'Create category',
}

export default function CreateCategoryPage() {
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
