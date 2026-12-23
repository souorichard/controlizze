import { getCategory } from '@/http/categories/get-category'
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

  const { category } = await getCategory({
    org,
    categoryId,
  })

  return <EditCategoryDialog category={category} />
}
