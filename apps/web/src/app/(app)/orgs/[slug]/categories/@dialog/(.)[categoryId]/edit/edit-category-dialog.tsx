import { InterceptedDialogContent } from '@/components/intercepted-dialog-content'
import {
  Dialog,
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
    <Dialog open>
      <InterceptedDialogContent>
        <DialogHeader>
          <DialogTitle>Edit category</DialogTitle>
          <DialogDescription>
            Update your category name and color
          </DialogDescription>
        </DialogHeader>

        <CategoryForm category={category} isDialog />
      </InterceptedDialogContent>
    </Dialog>
  )
}
