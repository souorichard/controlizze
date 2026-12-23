import { InterceptedDialogContent } from '@/components/intercepted-dialog-content'
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { CategoryForm } from '@/features/categories/components/category-form'

export function CreateCategoryDialog() {
  return (
    <Dialog open>
      <InterceptedDialogContent>
        <DialogHeader>
          <DialogTitle>Create category</DialogTitle>
          <DialogDescription>
            Choose a name and color for your category
          </DialogDescription>
        </DialogHeader>

        <CategoryForm isDialog />
      </InterceptedDialogContent>
    </Dialog>
  )
}
