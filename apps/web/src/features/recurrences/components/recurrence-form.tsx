'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { Repeat } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { Card, CardContent, CardFooter } from '@/components/card'
import { DatePicker } from '@/components/date-picker'
import { ErrorMessage } from '@/components/error-message'
import { useInterceptedDialogClose } from '@/components/intercepted-dialog-content'
import { CategorySelect } from '@/components/selects/category-select'
import { FrequencySelect } from '@/components/selects/frequency-select'
import { StatusSelect } from '@/components/selects/status-select'
import { TypeSelect } from '@/components/selects/type-select'
import { Spinner } from '@/components/spinner'
import { Button } from '@/components/ui/button'
import { DialogFooter } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useOrg } from '@/hooks/use-org'
import type { ActionResponse } from '@/interfaces/action'
import type { Recurrence } from '@/interfaces/recurrence'
import { cn } from '@/lib/utils'
import { formatAmount } from '@/utils/format-amount'
import { formatRecurrenceFrequency } from '@/utils/format-recurrence-frequency'
import { createRecurrenceAction, updateRecurrenceAction } from '../actions'
import { type RecurrenceData, recurrenceSchema } from '../schemas'

interface RecurrenceFormProps {
  recurrence?: Recurrence
  isDialog?: boolean
}

export function RecurrenceForm({
  recurrence,
  isDialog = false,
}: RecurrenceFormProps) {
  const org = useOrg()
  const router = useRouter()
  const queryClient = useQueryClient()

  const isEditing = Boolean(recurrence)

  const {
    control,
    register,
    handleSubmit,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<RecurrenceData>({
    resolver: zodResolver(recurrenceSchema),
    defaultValues: {
      title: recurrence?.title ?? '',
      description: recurrence?.description ?? '',
      type: recurrence?.type,
      category: recurrence?.category?.id ?? '',
      amount: recurrence?.amount ?? 0,
      status: recurrence?.status,
      interval: recurrence?.interval ?? 1,
      frequency: recurrence?.frequency ?? 'monthly',
      startDate: recurrence?.startDate ?? '',
      endDate: recurrence?.endDate ?? '',
    },
  })

  const [interval, frequency] = useWatch({
    control,
    name: ['interval', 'frequency'],
  })

  const hasValidSchedule =
    Number.isInteger(interval) && interval >= 1 && !!frequency

  const closeDialog = useInterceptedDialogClose(isSubmitting)

  async function handleUpsertRecurrence({
    title,
    description,
    type,
    category,
    amount,
    status,
    interval,
    frequency,
    startDate,
    endDate,
  }: RecurrenceData) {
    const values = {
      title,
      description,
      type,
      category,
      amount,
      status,
      interval,
      frequency,
      startDate,
      endDate,
    }
    let result: ActionResponse

    try {
      result = recurrence
        ? await updateRecurrenceAction(org, recurrence.id, values)
        : await createRecurrenceAction(org, values)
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
      queryClient.invalidateQueries({ queryKey: ['recurrences', org] }),
      queryClient.invalidateQueries({ queryKey: ['metrics', org] }),
    ]).catch(() => toast.warning('Could not refresh recurrences and metrics'))
    onDismiss()
  }

  function onDismiss() {
    if (isDialog) {
      ;(closeDialog ?? router.back)()
    } else {
      router.replace(`/orgs/${org}/recurrences`)
    }
  }

  const Container = isDialog ? 'div' : Card
  const Content = isDialog ? 'div' : CardContent
  const Footer = isDialog ? DialogFooter : CardFooter

  return (
    <Container>
      <form
        onSubmit={handleSubmit(handleUpsertRecurrence)}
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
              placeholder="Monthly salary"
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
              placeholder="Salary received every month..."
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
                  isRecurrence
                />
              )}
            />
            {errors.status && (
              <ErrorMessage>{errors.status.message}</ErrorMessage>
            )}
          </div>

          <div className="space-y-1 col-span-full sm:col-span-2">
            <Label htmlFor="interval">Repeat every</Label>

            <Controller
              control={control}
              name="interval"
              render={({ field }) => (
                <Input
                  {...field}
                  id="interval"
                  type="text"
                  inputMode="numeric"
                  placeholder="1"
                  value={field.value || ''}
                  onChange={(event) => {
                    const digits = event.target.value.replace(/\D/g, '')

                    field.onChange(Number(digits))
                  }}
                  disabled={isSubmitting}
                />
              )}
            />

            {errors.interval && (
              <ErrorMessage>{errors.interval.message}</ErrorMessage>
            )}
          </div>

          <div className="space-y-1 col-span-full sm:col-span-2">
            <Label htmlFor="frequency">Frequency</Label>
            <Controller
              control={control}
              name="frequency"
              render={({ field }) => (
                <FrequencySelect
                  value={field.value}
                  onValueChange={field.onChange}
                  className="w-full"
                />
              )}
            />
            {errors.frequency && (
              <ErrorMessage>{errors.frequency.message}</ErrorMessage>
            )}
          </div>

          {hasValidSchedule && (
            <div className="col-span-full px-4 py-3 flex items-center gap-2 bg-muted/60 rounded-md">
              <Repeat className="size-4 shrink-0 text-muted-foreground" />

              <p className="text-xs text-muted-foreground">
                Transactions will be generated{' '}
                <span className="font-medium text-foreground">
                  {formatRecurrenceFrequency(frequency, interval).toLowerCase()}
                </span>
              </p>
            </div>
          )}

          <div className="space-y-1 col-span-2">
            <Label htmlFor="startDate">Start date</Label>
            <Controller
              control={control}
              name="startDate"
              render={({ field }) => (
                <DatePicker
                  placeholder="Select start recurrence date"
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={isSubmitting}
                />
              )}
            />
            {errors.startDate && (
              <ErrorMessage>{errors.startDate.message}</ErrorMessage>
            )}
          </div>

          <div className="space-y-1 col-span-full lg:col-span-2">
            <Label htmlFor="endDate">End date</Label>
            <Controller
              control={control}
              name="endDate"
              render={({ field }) => (
                <DatePicker
                  placeholder="Select end recurrence date"
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={isSubmitting}
                />
              )}
            />
            {errors.endDate && (
              <ErrorMessage>{errors.endDate.message}</ErrorMessage>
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
