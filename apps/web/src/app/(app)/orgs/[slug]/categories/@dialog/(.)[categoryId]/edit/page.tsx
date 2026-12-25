import { EditDetailNotFoundDialog } from '@/components/edit-detail-not-found-dialog'
import { getCategoryForEdit } from '@/features/categories/get-category-for-edit'
import { EditCategoryDialog } from './edit-category-dialog'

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
  if (!category) return <EditDetailNotFoundDialog title="Category not found" />

  return <EditCategoryDialog category={category} />
}
