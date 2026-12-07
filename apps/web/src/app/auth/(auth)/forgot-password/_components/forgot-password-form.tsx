'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight, Loader2, Mail } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { ErrorMessage } from '@/components/error-message'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { ActionResponse } from '@/interfaces/action'
import { requestPasswordRecoverAction } from '../actions'
import { type ForgotPasswordData, forgotPasswordSchema } from '../schemas'

export function ForgotPasswordForm() {
  const {
    reset,
    register,
    handleSubmit,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ForgotPasswordData>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: '',
    },
  })

  async function handleRequestPasswordRecover({ email }: ForgotPasswordData) {
    let result: ActionResponse

    try {
      result = await requestPasswordRecoverAction({ email })
    } catch {
      toast.error('Something went wrong')
      return
    }

    if (!result.success) {
      toast.error(result.message)
      return
    }

    reset()
    toast.success(result.message)
  }

  return (
    <form
      onSubmit={handleSubmit(handleRequestPasswordRecover)}
      className="space-y-4"
    >
      <div className="space-y-1">
        <Label>Email</Label>
        <Input
          type="email"
          placeholder="john@example.com"
          startAdornment={<Mail className="size-4 text-muted-foreground" />}
          disabled={isSubmitting}
          {...register('email')}
        />
        {errors.email && <ErrorMessage>{errors.email.message}</ErrorMessage>}
      </div>

      <Button
        type="submit"
        className="w-full"
        disabled={!isDirty || isSubmitting}
      >
        {isSubmitting ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <>
            Send email
            <ArrowRight className="size-4" />
          </>
        )}
      </Button>
    </form>
  )
}
