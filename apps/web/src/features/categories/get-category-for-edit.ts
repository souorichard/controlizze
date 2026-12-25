import { getCategory } from '@/http/categories/get-category'
import { requireFinancialAccess } from '@/utils/auth'
import { readEditDetail } from '@/utils/read-edit-detail'

export async function getCategoryForEdit(org: string, categoryId: string) {
  await requireFinancialAccess(org, 'Category', 'update')

  const result = await readEditDetail(() => getCategory({ org, categoryId }))
  return result?.category ?? null
}
