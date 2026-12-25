'use client'

import { useRouter } from 'next/navigation'
import { InterceptedDialogContent } from './intercepted-dialog-content'
import { Dialog, DialogFooter, DialogHeader, DialogTitle } from './ui/dialog'

export function EditDetailNotFoundDialog({ title }: { title: string }) {
  const router = useRouter()

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) router.back()
      }}
    >
      <InterceptedDialogContent
        showCloseButton={false}
        aria-describedby={undefined}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <DialogFooter showCloseButton />
      </InterceptedDialogContent>
    </Dialog>
  )
}
