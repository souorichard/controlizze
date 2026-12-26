'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { Card, CardContent, CardFooter } from '@/components/card'
import { DatePicker } from '@/components/date-picker'
import { ErrorMessage } from '@/components/error-message'
import { useInterceptedDialogClose } from '@/components/intercepted-dialog-content'
import { CategorySelect } from '@/components/selects/category-select'
import { StatusSelect } from '@/components/selects/status-select'
import { TypeSelect } from '@/components/selects/type-select'
import { Spinner } from '@/components/spinner'
import { Button } from '@/components/ui/button'
import { DialogFooter } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useOrg } from '@/hooks/use-org'
import type { ActionResponse } from '@/interfaces/action'
import type { Transaction } from '@/interfaces/transaction'
import { cn } from '@/lib/utils'
import { formatAmount } from '@/utils/format-amount'
import { createTransactionAction, updateTransactionAction } from '../actions'
import { type TransactionData, transactionSchema } from '../schemas'

interface TransactionFormProps {
  transaction?: Transaction
  isDialog?: boolean
}

export function TransactionForm({
  transaction,
  isDialog = false,
}: TransactionFormProps) {
  const org = useOrg()
  const router = useRouter()
  const queryClient = useQueryClient()

  const isEditing = Boolean(transaction)

  const {
    control,
    register,
    handleSubmit,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<TransactionData>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      title: transaction?.title ?? '',
      description: transaction?.description ?? '',
      type: transaction?.type,
      category: transaction?.category?.id ?? '',
      amount: transaction?.amount ?? 0,
      status: transaction?.status,
      transactionDate: transaction?.transactionDate ?? '',
    },
  })

  const closeDialog = useInterceptedDialogClose(isSubmitting)

  async function handleUpsertTransaction({
    title,
    description,
    type,
    category,
    amount,
    status,
    transactionDate,
  }: TransactionData) {
    const values = {
      title,
      description,
      type,
      category,
      amount,
      status,
      transactionDate,
    }
    let result: ActionResponse

    try {
      result = transaction
        ? await updateTransactionAction(org, transaction.id, values)
        : await createTransactionAction(org, values)
    } catch {
      toast.error('Something went wrong')
      return
    }

    if (!result.success) {
      toast.error(result.message)

      return
    }

    toast.success(result.message)
    void Promise.all([
      queryClient.invalidateQueries({ queryKey: ['transactions', org] }),
      queryClient.invalidateQueries({ queryKey: ['metrics', org] }),
    ]).catch(() => toast.warning('Could not refresh transactions and metrics'))
    onDismiss()
  }

  function onDismiss() {
    if (isDialog) {
      ;(closeDialog ?? router.back)()
    } else {
      router.replace(`/orgs/${org}/transactions`)
    }
  }

  const Container = isDialog ? 'div' : Card
  const Content = isDialog ? 'div' : CardContent
  const Footer = isDialog ? DialogFooter : CardFooter

  return (
    <Container>
      <form
        onSubmit={handleSubmit(handleUpsertTransaction)}
        className={cn(isDialog && 'space-y-4')}
      >
        <Content
          className={cn(
            'grid gap-4',
            isDialog && 'grid-cols-2',
            !isDialog && 'p-5 grid-cols-2 sm:grid-cols-4',
          )}
        >
          <div className="space-y-1 col-span-full">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              type="text"
              placeholder="Salary for June"
              disabled={isSubmitting}
              {...register('title')}
            />
            {errors.title && (
              <ErrorMessage>{errors.title.message}</ErrorMessage>
            )}
          </div>

          <div className="space-y-1 col-span-full">
            <Label htmlFor="description">Description</Label>
            <Input
              id="description"
              type="text"
              placeholder="This is the salary for June..."
              disabled={isSubmitting}
              {...register('description')}
            />
            {errors.description && (
              <ErrorMessage>{errors.description.message}</ErrorMessage>
            )}
          </div>

          <div className="space-y-1 col-span-full sm:col-span-2">
            <Label htmlFor="type">Type</Label>
            <Controller
              control={control}
              name="type"
              render={({ field }) => (
                <TypeSelect
                  value={field.value}
                  onValueChange={field.onChange}
                  className="w-full"
                />
              )}
            />
            {errors.type && <ErrorMessage>{errors.type.message}</ErrorMessage>}
          </div>

          <div className="space-y-1 col-span-full sm:col-span-2">
            <Label htmlFor="category">Category</Label>
            <Controller
              control={control}
              name="category"
              render={({ field }) => (
                <CategorySelect
                  value={field.value}
                  onValueChange={field.onChange}
                  className="w-full"
                />
              )}
            />
            {errors.category && (
              <ErrorMessage>{errors.category.message}</ErrorMessage>
            )}
          </div>

          <div className="space-y-1 col-span-full sm:col-span-2">
            <Label htmlFor="amount">Amount</Label>
            <Controller
              name="amount"
              control={control}
              render={({ field }) => (
                <Input
                  id="amount"
                  type="text"
                  inputMode="numeric"
                  placeholder="0,00"
                  startAdornment={
                    <span className="text-sm text-muted-foreground">R$</span>
                  }
                  value={formatAmount(field.value)}
                  onChange={(event) => {
                    const digits = event.target.value.replace(/\D/g, '')
                    const amount = Number(digits) / 100

                    field.onChange(amount)
                  }}
                  disabled={isSubmitting}
                />
              )}
            />
            {errors.amount && (
              <ErrorMessage>{errors.amount.message}</ErrorMessage>
            )}
          </div>

          <div className="space-y-1 col-span-full sm:col-span-2">
            <Label htmlFor="status">Status</Label>
            <Controller
              control={control}
              name="status"
              render={({ field }) => (
                <StatusSelect
                  value={field.value}
                  onValueChange={field.onChange}
                  className="w-full"
                />
              )}
            />
            {errors.status && (
              <ErrorMessage>{errors.status.message}</ErrorMessage>
            )}
          </div>

          <div className="space-y-1 col-span-full">
            <Label htmlFor="transactionDate">Transaction date</Label>
            <Controller
              control={control}
              name="transactionDate"
              render={({ field }) => (
                <DatePicker
                  placeholder="Select transaction date"
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={isSubmitting}
                />
              )}
            />
            {errors.transactionDate && (
              <ErrorMessage>{errors.transactionDate.message}</ErrorMessage>
            )}
          </div>
        </Content>

        <Footer>
          {isDialog && (
            <Button
              type="button"
              variant="ghost"
              onClick={onDismiss}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
          )}

          <Button
            type="submit"
            className={cn(!isDialog && 'ml-auto')}
            disabled={isSubmitting || !isDirty}
          >
            {isSubmitting ? <Spinner /> : isEditing ? 'Save changes' : 'Create'}
          </Button>
        </Footer>
      </form>
    </Container>
  )
}
