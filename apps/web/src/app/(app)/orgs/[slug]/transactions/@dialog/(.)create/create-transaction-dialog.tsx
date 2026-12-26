import { InterceptedDialog } from '@/components/intercepted-dialog-content'
import {
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { TransactionForm } from '@/features/transactions/components/transaction-form'

export function CreateTransactionDialog() {
  return (
    <InterceptedDialog>
      <DialogHeader>
        <DialogTitle>Create transaction</DialogTitle>
        <DialogDescription>Record a new income or expense</DialogDescription>
      </DialogHeader>

      <TransactionForm isDialog />
    </InterceptedDialog>
  )
}
