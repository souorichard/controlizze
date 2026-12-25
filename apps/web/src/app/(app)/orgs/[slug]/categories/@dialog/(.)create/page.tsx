import { requireFinancialAccess } from '@/utils/auth'
import { CreateCategoryDialog } from './create-category-dialog'

export default async function CreateCategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  await requireFinancialAccess(slug, 'Category', 'create')

  return <CreateCategoryDialog />
}
