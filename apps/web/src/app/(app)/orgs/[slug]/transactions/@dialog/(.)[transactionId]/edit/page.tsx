import { getTransaction } from '@/http/transactions/get-transaction'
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

  const { transaction } = await getTransaction({
    org,
    transactionId,
  })

  return <EditTransactionDialog transaction={transaction} />
}
