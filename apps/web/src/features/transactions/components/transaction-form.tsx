'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { Card, CardContent, CardFooter } from '@/components/card'
import { DatePicker } from '@/components/date-picker'
import { ErrorMessage } from '@/components/error-message'
import { CategorySelect } from '@/components/selects/category-select'
import { StatusSelect } from '@/components/selects/status-select'
import { TypeSelect } from '@/components/selects/type-select'
import { Button } from '@/components/ui/button'
import { DialogFooter } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useOrg } from '@/hooks/use-org'
import { cn } from '@/lib/utils'
import { createTransactionAction } from '../actions'
import { type CreateTransactionData, createTransactionSchema } from '../schemas'

interface TransactionFormProps {
  isDialog?: boolean
}

export function TransactionForm({ isDialog = false }: TransactionFormProps) {
  const org = useOrg()
  const router = useRouter()
  const queryClient = useQueryClient()

  const {
    control,
    register,
    handleSubmit,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<CreateTransactionData>({
    resolver: zodResolver(createTransactionSchema),
    defaultValues: {
      title: '',
      description: '',
      // type: '',
      category: '',
      amount: 0,
      // status: '',
      transactionDate: '',
    },
  })

  async function handleUpsertTransaction({
    title,
    description,
    type,
    category,
    amount,
    status,
    transactionDate,
  }: CreateTransactionData) {
    const { success, message } = await createTransactionAction(org, {
      title,
      description,
      type,
      category,
      amount,
      status,
      transactionDate,
    })

    if (!success) {
      toast.error(message)

      return
    }

    void queryClient.invalidateQueries({ queryKey: ['transactions', org] })
    void queryClient.invalidateQueries({ queryKey: ['metrics', org] })

    toast.success(message)
    onDismiss()
  }

  function onDismiss() {
    if (isDialog) {
      router.back()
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
            !isDialog && 'p-5 grid-cols-2 lg:grid-cols-4',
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

          <div className="space-y-1 col-span-full lg:col-span-1">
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

          <div className="space-y-1 col-span-full lg:col-span-1">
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

          <div className="space-y-1">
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
                  value={new Intl.NumberFormat('pt-BR', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  }).format(field.value ?? 0)}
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

          <div className="space-y-1">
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
            {errors.status && (
              <ErrorMessage>{errors.status.message}</ErrorMessage>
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
            {isSubmitting ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              'Create'
            )}
          </Button>
        </Footer>
      </form>
    </Container>
  )

  // if (isDialog) {
  //   return (
  //     <form
  //       onSubmit={handleSubmit(handleUpsertTransaction)}
  //       className="space-y-4"
  //     >
  //       <div className="flex flex-col gap-4">
  //         <div className="space-y-1">
  //           <Label htmlFor="title">Title</Label>
  //           <Input
  //             id="title"
  //             type="text"
  //             placeholder="Salary for June"
  //             disabled={isSubmitting}
  //             {...register('title')}
  //           />
  //           {errors.title && (
  //             <ErrorMessage>{errors.title.message}</ErrorMessage>
  //           )}
  //         </div>

  //         <div className="space-y-1">
  //           <Label htmlFor="description">Description</Label>
  //           <Input
  //             id="description"
  //             type="text"
  //             placeholder="This is the salary for June 2023..."
  //             disabled={isSubmitting}
  //             {...register('description')}
  //           />
  //           {errors.description && (
  //             <ErrorMessage>{errors.description.message}</ErrorMessage>
  //           )}
  //         </div>
  //       </div>

  //       <DialogFooter>
  //         <Button
  //           type="button"
  //           variant="ghost"
  //           onClick={onDismiss}
  //           disabled={isSubmitting}
  //         >
  //           Cancel
  //         </Button>

  //         <Button type="submit" disabled={isSubmitting || !isDirty}>
  //           {isSubmitting ? (
  //             <Loader2 className="size-4 animate-spin" />
  //           ) : (
  //             'Create'
  //           )}
  //         </Button>
  //       </DialogFooter>
  //     </form>
  //   )
  // }

  // return (
  //   <div className="bg-card/60 rounded-xl border overflow-hidden">
  //     <form onSubmit={handleSubmit(handleUpsertTransaction)}>
  //       <div className="p-5 flex flex-col gap-4">
  //         <div className="space-y-1">
  //           <Label htmlFor="title">Title</Label>
  //           <Input
  //             id="title"
  //             type="text"
  //             placeholder="Salary for June"
  //             disabled={isSubmitting}
  //             {...register('title')}
  //           />
  //           {errors.title && (
  //             <ErrorMessage>{errors.title.message}</ErrorMessage>
  //           )}
  //         </div>

  //         <div className="space-y-1">
  //           <Label htmlFor="description">Description</Label>
  //           <Input
  //             id="description"
  //             type="text"
  //             placeholder="This is the salary for June 2023..."
  //             disabled={isSubmitting}
  //             {...register('description')}
  //           />
  //           {errors.description && (
  //             <ErrorMessage>{errors.description.message}</ErrorMessage>
  //           )}
  //         </div>
  //       </div>
  //       <div className="px-5 py-3 flex gap-3 border-t">
  //         <Button
  //           type="submit"
  //           className="ml-auto"
  //           disabled={isSubmitting || !isDirty}
  //         >
  //           {isSubmitting ? (
  //             <Loader2 className="size-4 animate-spin" />
  //           ) : (
  //             'Create'
  //           )}
  //         </Button>
  //       </div>
  //     </form>
  //   </div>
  // )
}
