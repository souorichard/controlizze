import { InterceptedDialog } from '@/components/intercepted-dialog-content'
import {
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { RecurrenceForm } from '@/features/recurrences/components/recurrence-form'

export function CreateRecurrenceDialog() {
  return (
    <InterceptedDialog>
      <DialogHeader>
        <DialogTitle>Create recurrence</DialogTitle>
        <DialogDescription>
          Schedule recurring income or expenses
        </DialogDescription>
      </DialogHeader>

      <RecurrenceForm isDialog />
    </InterceptedDialog>
  )
}
