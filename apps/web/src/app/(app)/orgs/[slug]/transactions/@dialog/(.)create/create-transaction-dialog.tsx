import { InterceptedDialogContent } from '@/components/intercepted-dialog-content'
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { TransactionForm } from '@/features/transactions/components/transaction-form'

export function CreateTransactionDialog() {
  return (
    <Dialog open>
      <InterceptedDialogContent>
        <DialogHeader>
          <DialogTitle>Create transaction</DialogTitle>
          <DialogDescription>
            Let's get your transaction set up. It only takes a minute
          </DialogDescription>
        </DialogHeader>

        <TransactionForm isDialog />
      </InterceptedDialogContent>
    </Dialog>
  )
}
