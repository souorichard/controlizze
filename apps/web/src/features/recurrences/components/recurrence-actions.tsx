'use client'

import { useQueryClient } from '@tanstack/react-query'
import {
  Ban,
  EllipsisVertical,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  Trash2,
} from 'lucide-react'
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
import type { Recurrence, RecurrenceStatus } from '@/interfaces/recurrence'
import {
  deleteRecurrenceAction,
  updateRecurrenceStatusAction,
} from '../actions'

interface RecurrenceActionsProps {
  author: Recurrence['owner']
  currentUserId: string
  recurrenceId: string
  recurrenceStatus: RecurrenceStatus
  isScheduleEnded: boolean
}

export function RecurrenceActions({
  author,
  currentUserId,
  recurrenceId,
  recurrenceStatus,
  isScheduleEnded,
}: RecurrenceActionsProps) {
  const org = useOrg()
  const queryClient = useQueryClient()

  const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [isPending, setIsPending] = useState(false)

  const isActive = recurrenceStatus === 'active'
  const isPaused = recurrenceStatus === 'paused'
  const isCanceled = recurrenceStatus === 'canceled'
  const isCompleted = isActive && isScheduleEnded

  async function handleUpdateStatus(status: RecurrenceStatus) {
    if (isPending) return

    setIsPending(true)

    let result: ActionResponse

    try {
      result = await updateRecurrenceStatusAction(org, recurrenceId, status)
    } catch {
      toast.error('Something went wrong')
      return
    } finally {
      setIsPending(false)
    }

    if (!result.success) {
      toast.error(result.message)
      return
    }

    toast.success(result.message)
    setIsCancelDialogOpen(false)

    void queryClient
      .invalidateQueries(
        { queryKey: ['recurrences', org] },
        { throwOnError: true },
      )
      .catch(() => toast.warning('Could not refresh recurrences'))
  }

  async function handleDeleteRecurrence() {
    if (isPending) return

    setIsPending(true)

    let result: ActionResponse

    try {
      result = await deleteRecurrenceAction(org, recurrenceId)
    } catch {
      toast.error('Something went wrong')
      return
    } finally {
      setIsPending(false)
    }

    if (!result.success) {
      toast.error(result.message)
      return
    }

    toast.success(result.message)
    setIsDeleteDialogOpen(false)

    void queryClient
      .invalidateQueries(
        { queryKey: ['recurrences', org] },
        { throwOnError: true },
      )
      .catch(() => toast.warning('Could not refresh recurrences'))
  }

  return (
    <>
      <DropdownMenu>
        <Tooltip>
          <TooltipTrigger asChild>
            <DropdownMenuTrigger asChild>
              <Button
                size="icon"
                variant="ghost"
                aria-label="Recurrence actions"
                disabled={isPending}
                className="transition-opacity md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 md:aria-expanded:opacity-100"
              >
                {isPending ? (
                  <Spinner />
                ) : (
                  <EllipsisVertical className="size-4" />
                )}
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
            <Link href={`/orgs/${org}/recurrences/${recurrenceId}/edit`}>
              <Pencil className="size-4" />
              Edit
            </Link>
          </DropdownMenuItem>

          {!isCompleted && (
            <>
              <DropdownMenuSeparator />

              {isActive && (
                <DropdownMenuItem
                  disabled={isPending}
                  onSelect={() => handleUpdateStatus('paused')}
                >
                  <Pause className="size-4" />
                  Pause
                </DropdownMenuItem>
              )}

              {isPaused && (
                <DropdownMenuItem
                  disabled={isPending}
                  onSelect={() => handleUpdateStatus('active')}
                >
                  <Play className="size-4" />
                  Resume
                </DropdownMenuItem>
              )}

              {isCanceled && (
                <DropdownMenuItem
                  disabled={isPending}
                  onSelect={() => handleUpdateStatus('active')}
                >
                  <RotateCcw className="size-4" />
                  Reactivate
                </DropdownMenuItem>
              )}

              {!isCanceled && (
                <DropdownMenuItem
                  disabled={isPending}
                  onSelect={() => setIsCancelDialogOpen(true)}
                >
                  <Ban className="size-4" />
                  Cancel
                </DropdownMenuItem>
              )}
            </>
          )}

          <DropdownMenuSeparator />

          <DropdownMenuItem
            variant="destructive"
            disabled={isPending}
            onSelect={() => setIsDeleteDialogOpen(true)}
          >
            <Trash2 className="size-4" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog
        open={isCancelDialogOpen}
        onOpenChange={(open) => {
          if (!isPending) setIsCancelDialogOpen(open)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogMedia className="bg-warning/10 text-warning">
              <Ban />
            </AlertDialogMedia>

            <AlertDialogTitle>Cancel recurrence?</AlertDialogTitle>

            <AlertDialogDescription>
              Stop generating new transactions. Existing transactions will be
              preserved, and you can reactivate this recurrence later.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Go back</AlertDialogCancel>

            <Button
              onClick={() => handleUpdateStatus('canceled')}
              disabled={isPending}
            >
              {isPending && <Spinner />}
              Cancel recurrence
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={isDeleteDialogOpen}
        onOpenChange={(open) => {
          if (!isPending) setIsDeleteDialogOpen(open)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogMedia className="bg-danger/10 text-danger">
              <Trash2 />
            </AlertDialogMedia>

            <AlertDialogTitle>Delete recurrence?</AlertDialogTitle>

            <AlertDialogDescription>
              This recurrence will be permanently deleted. Existing transactions
              will be preserved.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>

            <Button
              variant="destructive"
              onClick={handleDeleteRecurrence}
              disabled={isPending}
            >
              {isPending && <Spinner />}
              Delete recurrence
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
