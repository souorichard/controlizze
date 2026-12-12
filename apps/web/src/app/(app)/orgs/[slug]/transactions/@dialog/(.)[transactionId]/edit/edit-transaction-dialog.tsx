import { InterceptedDialogContent } from '@/components/intercepted-dialog-content'
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { TransactionForm } from '@/features/transactions/components/transaction-form'
import type { Transaction } from '@/interfaces/transaction'

interface EditTransactionDialogProps {
  transaction: Transaction
}

export function EditTransactionDialog({
  transaction,
}: EditTransactionDialogProps) {
  return (
    <Dialog open>
      <InterceptedDialogContent>
        <DialogHeader>
          <DialogTitle>Edit transaction</DialogTitle>
          <DialogDescription>
            Update your transaction details.
          </DialogDescription>
        </DialogHeader>

        <TransactionForm transaction={transaction} isDialog />
      </InterceptedDialogContent>
    </Dialog>
  )
}
