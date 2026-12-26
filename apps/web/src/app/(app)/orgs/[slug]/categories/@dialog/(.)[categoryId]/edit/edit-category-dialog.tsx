import { InterceptedDialog } from '@/components/intercepted-dialog-content'
import {
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { CategoryForm } from '@/features/categories/components/category-form'
import type { Category } from '@/interfaces/category'

interface EditCategoryDialogProps {
  category: Category
}

export function EditCategoryDialog({ category }: EditCategoryDialogProps) {
  return (
    <InterceptedDialog>
      <DialogHeader>
        <DialogTitle>Edit category</DialogTitle>
        <DialogDescription>
          Update your category name and color
        </DialogDescription>
      </DialogHeader>

      <CategoryForm category={category} isDialog />
    </InterceptedDialog>
  )
}
