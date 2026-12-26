'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { useId } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { Card, CardContent, CardFooter } from '@/components/card'
import { ColorPicker } from '@/components/color-picker'
import { ErrorMessage } from '@/components/error-message'
import { useInterceptedDialogClose } from '@/components/intercepted-dialog-content'
import { Spinner } from '@/components/spinner'
import { Button } from '@/components/ui/button'
import { DialogFooter } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useOrg } from '@/hooks/use-org'
import type { ActionResponse } from '@/interfaces/action'
import type { Category } from '@/interfaces/category'
import { cn } from '@/lib/utils'
import { isCategoryColor } from '@/utils/category-color'
import { createCategoryAction, updateCategoryAction } from '../actions'
import { type CategoryData, categorySchema } from '../schema'

interface CategoryFormProps {
  category?: Category
  isDialog?: boolean
}

export function CategoryForm({
  category,
  isDialog = false,
}: CategoryFormProps) {
  const org = useOrg()
  const router = useRouter()
  const queryClient = useQueryClient()
  const colorLabelId = useId()

  const isEditing = Boolean(category)

  const {
    control,
    register,
    handleSubmit,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<CategoryData>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: category?.name ?? '',
      color: category?.color ?? '',
    },
  })

  const closeDialog = useInterceptedDialogClose(isSubmitting)

  async function handleUpsertCategory({ name, color }: CategoryData) {
    const values = {
      name,
      color,
    }
    let result: ActionResponse

    try {
      result = category
        ? await updateCategoryAction(org, category.id, values)
        : await createCategoryAction(org, values)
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
      queryClient.invalidateQueries({ queryKey: ['categories', org] }),
      queryClient.invalidateQueries({ queryKey: ['metrics', org] }),
    ]).catch(() => toast.warning('Could not refresh categories and metrics'))
    onDismiss()
  }

  function onDismiss() {
    if (isDialog) {
      ;(closeDialog ?? router.back)()
    } else {
      router.replace(`/orgs/${org}/categories`)
    }
  }

  const Container = isDialog ? 'div' : Card
  const Content = isDialog ? 'div' : CardContent
  const Footer = isDialog ? DialogFooter : CardFooter

  return (
    <Container>
      <form
        onSubmit={handleSubmit(handleUpsertCategory)}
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
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              type="text"
              placeholder="Contability"
              disabled={isSubmitting}
              {...register('name')}
            />
            {errors.name && <ErrorMessage>{errors.name.message}</ErrorMessage>}
          </div>

          <div className="space-y-1 col-span-full">
            <Label id={colorLabelId}>Color</Label>
            <Controller
              control={control}
              name="color"
              render={({ field }) => (
                <>
                  {field.value.startsWith('#') &&
                    isCategoryColor(field.value) && (
                      <div className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                        <span
                          aria-hidden="true"
                          className="size-4 shrink-0 rounded-full border"
                          style={{ backgroundColor: field.value }}
                        />
                        <span>Current color {field.value}</span>
                      </div>
                    )}
                  <ColorPicker
                    aria-labelledby={colorLabelId}
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={isSubmitting}
                    className="mt-2"
                  />
                </>
              )}
            />
            {errors.color && (
              <ErrorMessage>{errors.color.message}</ErrorMessage>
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
