import { InterceptedDialogContent } from '@/components/intercepted-dialog-content'
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { RecurrenceForm } from '@/features/recurrences/components/recurrence-form'
import type { Recurrence } from '@/interfaces/recurrence'

interface EditRecurrenceDialogProps {
  recurrence: Recurrence
}

export function EditRecurrenceDialog({
  recurrence,
}: EditRecurrenceDialogProps) {
  return (
    <Dialog open>
      <InterceptedDialogContent>
        <DialogHeader>
          <DialogTitle>Edit recurrence</DialogTitle>
          <DialogDescription>
            Update your recurrence details and schedule
          </DialogDescription>
        </DialogHeader>

        <RecurrenceForm recurrence={recurrence} isDialog />
      </InterceptedDialogContent>
    </Dialog>
  )
}
