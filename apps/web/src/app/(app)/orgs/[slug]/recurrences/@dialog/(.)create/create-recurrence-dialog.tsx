import { InterceptedDialogContent } from '@/components/intercepted-dialog-content'
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { RecurrenceForm } from '@/features/recurrences/components/recurrence-form'

export function CreateRecurrenceDialog() {
  return (
    <Dialog open>
      <InterceptedDialogContent>
        <DialogHeader>
          <DialogTitle>Create recurrence</DialogTitle>
          <DialogDescription>
            Schedule automatic income or expense transactions
          </DialogDescription>
        </DialogHeader>

        <RecurrenceForm isDialog />
      </InterceptedDialogContent>
    </Dialog>
  )
}
