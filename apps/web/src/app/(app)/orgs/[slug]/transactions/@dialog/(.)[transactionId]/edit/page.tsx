import { EditDetailNotFoundDialog } from '@/components/edit-detail-not-found-dialog'
import { getTransactionForEdit } from '@/features/transactions/get-transaction-for-edit'
import { EditTransactionDialog } from './edit-transaction-dialog'

interface EditTransactionPageProps {
  params: Promise<{
    slug: string
    transactionId: string
  }>
}

export default async function EditTransactionPage({
  params,
}: EditTransactionPageProps) {
  const { slug: org, transactionId } = await params

  const transaction = await getTransactionForEdit(org, transactionId)
  if (!transaction)
    return <EditDetailNotFoundDialog title="Transaction not found" />

  return <EditTransactionDialog transaction={transaction} />
}
