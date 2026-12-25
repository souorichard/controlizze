import { requireFinancialAccess } from '@/utils/auth'
import { CreateTransactionDialog } from './create-transaction-dialog'

export default async function CreateTransactionPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  await requireFinancialAccess(slug, 'Transaction', 'create')

  return <CreateTransactionDialog />
}
