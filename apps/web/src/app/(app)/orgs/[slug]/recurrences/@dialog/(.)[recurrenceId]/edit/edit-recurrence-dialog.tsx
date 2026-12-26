import { InterceptedDialog } from '@/components/intercepted-dialog-content'
import {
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
    <InterceptedDialog>
      <DialogHeader>
        <DialogTitle>Edit recurrence</DialogTitle>
        <DialogDescription>
          Update your recurrence details and schedule
        </DialogDescription>
      </DialogHeader>

      <RecurrenceForm recurrence={recurrence} isDialog />
    </InterceptedDialog>
  )
}
