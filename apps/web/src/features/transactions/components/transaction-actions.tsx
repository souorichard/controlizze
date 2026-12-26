'use client'

import { useQueryClient } from '@tanstack/react-query'
import {
  Ban,
  Check,
  Clock,
  EllipsisVertical,
  Pencil,
  RotateCcw,
  Trash2,
} from 'lucide-react'
import Link from 'next/link'
import { useRef, useState } from 'react'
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
import type { Transaction, TransactionStatus } from '@/interfaces/transaction'
import {
  deleteTransactionAction,
  updateTransactionStatusAction,
} from '../actions'

interface TransactionActionsProps {
  author: Transaction['owner']
  currentUserId: string
  transactionId: string
  transactionStatus: TransactionStatus
}

export function TransactionActions({
  author,
  currentUserId,
  transactionId,
  transactionStatus,
}: TransactionActionsProps) {
  const org = useOrg()
  const queryClient = useQueryClient()

  const [dialog, setDialog] = useState<'cancel' | 'delete' | null>(null)
  const [isPending, setIsPending] = useState(false)
  const pending = useRef(false)

  function handleDialogOpenChange(open: boolean) {
    if (!open && !pending.current) setDialog(null)
  }

  async function handleMutation(operation: TransactionStatus | 'delete') {
    if (pending.current) return
    pending.current = true
    setIsPending(true)
    let result: ActionResponse

    try {
      result =
        operation === 'delete'
          ? await deleteTransactionAction(org, transactionId)
          : await updateTransactionStatusAction(org, transactionId, operation)
    } catch {
      toast.error('Something went wrong')
      return
    } finally {
      pending.current = false
      setIsPending(false)
    }

    if (!result.success) {
      toast.error(result.message)
      return
    }

    toast.success(result.message)
    setDialog(null)

    const options = { throwOnError: true }
    void Promise.all([
      queryClient.invalidateQueries(
        { queryKey: ['transactions', org] },
        options,
      ),
      queryClient.invalidateQueries({ queryKey: ['metrics', org] }, options),
      queryClient.invalidateQueries(
        {
          queryKey: ['categories', org],
          predicate: ({ queryKey }) => queryKey[2] !== 'options',
        },
        options,
      ),
    ]).catch(() => {
      toast.warning('Could not refresh transaction data')
    })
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
                aria-label="Transaction actions"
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

          <DropdownMenuItem asChild disabled={isPending}>
            <Link href={`/orgs/${org}/transactions/${transactionId}/edit`}>
              <Pencil className="size-4" />
              Edit
            </Link>
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          {transactionStatus === 'pending' && (
            <DropdownMenuItem
              disabled={isPending}
              onSelect={() => handleMutation('paid')}
            >
              <Check className="size-4" />
              Mark as paid
            </DropdownMenuItem>
          )}

          {transactionStatus === 'paid' && (
            <DropdownMenuItem
              disabled={isPending}
              onSelect={() => handleMutation('pending')}
            >
              <Clock className="size-4" />
              Mark as pending
            </DropdownMenuItem>
          )}

          {transactionStatus === 'canceled' ? (
            <DropdownMenuItem
              disabled={isPending}
              onSelect={() => handleMutation('pending')}
            >
              <RotateCcw className="size-4" />
              Reopen
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem
              disabled={isPending}
              onSelect={() => setDialog('cancel')}
            >
              <Ban className="size-4" />
              Cancel
            </DropdownMenuItem>
          )}

          <DropdownMenuSeparator />

          <DropdownMenuItem
            variant="destructive"
            disabled={isPending}
            onSelect={() => setDialog('delete')}
          >
            <Trash2 className="size-4" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog
        open={dialog === 'cancel'}
        onOpenChange={handleDialogOpenChange}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogMedia className="bg-warning/10 text-warning">
              <Ban />
            </AlertDialogMedia>

            <AlertDialogTitle>Cancel transaction?</AlertDialogTitle>
            <AlertDialogDescription>
              This transaction will be excluded from financial totals. You can
              reopen it later.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Go back</AlertDialogCancel>
            <Button
              onClick={() => handleMutation('canceled')}
              disabled={isPending}
            >
              {isPending && <Spinner />}
              Cancel transaction
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={dialog === 'delete'}
        onOpenChange={handleDialogOpenChange}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogMedia className="bg-danger/10 text-danger">
              <Trash2 />
            </AlertDialogMedia>

            <AlertDialogTitle>Delete transaction?</AlertDialogTitle>

            <AlertDialogDescription>
              This transaction will be permanently deleted. This action cannot
              be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>

            <Button
              variant="destructive"
              onClick={() => handleMutation('delete')}
              disabled={isPending}
            >
              {isPending ? <Spinner /> : 'Delete transaction'}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
