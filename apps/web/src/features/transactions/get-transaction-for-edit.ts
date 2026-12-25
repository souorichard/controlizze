import { transactionSchema } from '@controlizze/rbac'
import { redirect } from 'next/navigation'
import { getTransaction } from '@/http/transactions/get-transaction'
import { requireFinancialAccess } from '@/utils/auth'
import {
  financialModulePaths,
  getOrganizationPath,
} from '@/utils/organization-navigation'
import { readEditDetail } from '@/utils/read-edit-detail'

export async function getTransactionForEdit(
  org: string,
  transactionId: string,
) {
  const { permissions } = await requireFinancialAccess(org, 'Transaction')

  const result = await readEditDetail(() =>
    getTransaction({ org, transactionId }),
  )
  if (!result) return null

  const { transaction } = result
  const subject = transactionSchema.parse({
    id: transaction.id,
    ownerId: transaction.owner?.id ?? null,
  })

  if (permissions.cannot('update', subject)) {
    redirect(`${getOrganizationPath(org)}/${financialModulePaths.Transaction}`)
  }

  return transaction
}
