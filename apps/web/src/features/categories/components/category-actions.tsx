'use client'

import { useQueryClient } from '@tanstack/react-query'
import { EllipsisVertical, Pencil, Trash2 } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { toast } from 'sonner'
import { DropdownAuthorHeader } from '@/components/dropdown-author-header'
import { Spinner } from '@/components/spinner'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { useOrg } from '@/hooks/use-org'
import type { ActionResponse } from '@/interfaces/action'
import type { Category } from '@/interfaces/category'
import { invalidateCategoryData } from '@/lib/financial-cache'
import { deleteCategoryAction } from '../actions'

interface CategoryActionsProps {
  author: Category['owner']
  currentUserId: string
  categoryId: string
}

export function CategoryActions({
  author,
  currentUserId,
  categoryId,
}: CategoryActionsProps) {
  const org = useOrg()
  const queryClient = useQueryClient()

  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  async function handleDeleteCategory() {
    if (isDeleting) return

    setIsDeleting(true)
    let result: ActionResponse

    try {
      result = await deleteCategoryAction(org, categoryId)
    } catch {
      toast.error('Something went wrong')
      return
    } finally {
      setIsDeleting(false)
    }

    if (!result.success) {
      toast.error(result.message)
      return
    }

    toast.success(result.message)
    setIsDeleteDialogOpen(false)
    void invalidateCategoryData(queryClient, org, 'delete').catch(() =>
      toast.warning('Could not refresh category data'),
    )
  }

  return (
    <AlertDialog
      open={isDeleteDialogOpen}
      onOpenChange={(open) => {
        if (!isDeleting) setIsDeleteDialogOpen(open)
      }}
    >
      <DropdownMenu>
        <Tooltip>
          <TooltipTrigger asChild>
            <DropdownMenuTrigger asChild>
              <Button
                size="icon"
                variant="ghost"
                aria-label="Category actions"
                className="size-7 ml-auto transition-opacity md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 md:aria-expanded:opacity-100"
              >
                <EllipsisVertical className="size-3" />
              </Button>
            </DropdownMenuTrigger>
          </TooltipTrigger>

          <TooltipContent>Actions</TooltipContent>
        </Tooltip>

        <DropdownMenuContent
          align="end"
          className="w-56 min-w-0 max-w-(--radix-dropdown-menu-content-available-width)"
        >
          <DropdownAuthorHeader author={author} currentUserId={currentUserId} />

          <DropdownMenuItem asChild>
            <Link href={`/orgs/${org}/categories/${categoryId}/edit`}>
              <Pencil className="size-4" />
              Edit
            </Link>
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          <AlertDialogTrigger asChild>
            <DropdownMenuItem variant="destructive">
              <Trash2 className="size-4" />
              Delete
            </DropdownMenuItem>
          </AlertDialogTrigger>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia className="bg-danger/10 text-danger">
            <Trash2 />
          </AlertDialogMedia>

          <AlertDialogTitle>Delete category?</AlertDialogTitle>

          <AlertDialogDescription>
            This category will be permanently deleted. Linked transactions and
            recurrences will be preserved and become uncategorized. This action
            cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>

          <Button
            variant="destructive"
            onClick={handleDeleteCategory}
            disabled={isDeleting}
          >
            {isDeleting ? <Spinner /> : 'Delete category'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
