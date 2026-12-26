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
import { invalidateCategoryData } from '@/lib/financial-cache'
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
  const formId = useId()
  const nameId = `${formId}-name`
  const nameErrorId = `${nameId}-error`
  const colorLabelId = `${formId}-color-label`
  const colorErrorId = `${formId}-color-error`
  const legacyColorId = `${formId}-legacy-color`

  const isEditing = Boolean(category)

  const {
    control,
    register,
    handleSubmit,
    setError,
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
      const nameMessage =
        result.errors?.find(
          ({ path }) => path.length === 1 && path[0] === 'name',
        )?.message ?? (result.status === 409 ? result.message : undefined)
      const colorMessage = result.errors?.find(
        ({ path }) => path.length === 1 && path[0] === 'color',
      )?.message

      if (nameMessage)
        setError('name', { type: 'server', message: nameMessage })
      if (colorMessage)
        setError('color', { type: 'server', message: colorMessage })
      if (!nameMessage && !colorMessage) toast.error(result.message)

      return
    }

    toast.success(result.message)
    void invalidateCategoryData(
      queryClient,
      org,
      category ? 'update' : 'create',
    ).catch(() => toast.warning('Could not refresh category data'))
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
            <Label htmlFor={nameId}>Name</Label>
            <Input
              id={nameId}
              type="text"
              placeholder="Contability"
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? nameErrorId : undefined}
              {...register('name')}
            />
            {errors.name && (
              <div id={nameErrorId} role="alert">
                <ErrorMessage>{errors.name.message}</ErrorMessage>
              </div>
            )}
          </div>

          <div className="space-y-1 col-span-full">
            <Label id={colorLabelId}>Color</Label>
            <Controller
              control={control}
              name="color"
              render={({ field }) => {
                const isLegacyColor =
                  field.value.startsWith('#') && isCategoryColor(field.value)
                const describedBy = [
                  isLegacyColor && legacyColorId,
                  errors.color && colorErrorId,
                ]
                  .filter(Boolean)
                  .join(' ')

                return (
                  <>
                    {isLegacyColor && (
                      <div
                        id={legacyColorId}
                        className="mt-2 flex items-center gap-2 text-sm text-muted-foreground"
                      >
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
                      aria-invalid={Boolean(errors.color)}
                      aria-describedby={describedBy || undefined}
                      value={field.value}
                      onValueChange={field.onChange}
                      disabled={isSubmitting}
                      className="mt-2"
                    />
                  </>
                )
              }}
            />
            {errors.color && (
              <div id={colorErrorId} role="alert">
                <ErrorMessage>{errors.color.message}</ErrorMessage>
              </div>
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
