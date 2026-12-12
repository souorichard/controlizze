import { InterceptedDialogContent } from '@/components/intercepted-dialog-content'
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { OrgForm } from '@/features/orgs/components/org-form'

export function CreateOrgDialog() {
  return (
    <Dialog open>
      <InterceptedDialogContent>
        <DialogHeader>
          <DialogTitle>Create organization</DialogTitle>
          <DialogDescription>
            Set up an organization to manage your finances.
          </DialogDescription>
        </DialogHeader>

        <OrgForm viewMode="dialog" />
      </InterceptedDialogContent>
    </Dialog>
  )
}
