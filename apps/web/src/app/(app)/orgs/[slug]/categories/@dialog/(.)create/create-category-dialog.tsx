import { InterceptedDialog } from '@/components/intercepted-dialog-content'
import {
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { CategoryForm } from '@/features/categories/components/category-form'

export function CreateCategoryDialog() {
  return (
    <InterceptedDialog>
      <DialogHeader>
        <DialogTitle>Create category</DialogTitle>
        <DialogDescription>
          Choose a name and color for your category
        </DialogDescription>
      </DialogHeader>

      <CategoryForm isDialog />
    </InterceptedDialog>
  )
}
