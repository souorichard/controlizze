'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight, Loader2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { ErrorMessage } from '@/components/error-message'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import type { ActionResponse } from '@/interfaces/action'
import { PasswordInput } from '../../../_components/password-input'
import { resetPasswordAction } from '../actions'
import { type ResetPasswordData, resetPasswordSchema } from '../schemas'

interface ResetPasswordFormProps {
  code: string
}

export function ResetPasswordForm({ code }: ResetPasswordFormProps) {
  const router = useRouter()

  const {
    reset,
    register,
    handleSubmit,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ResetPasswordData>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      password: '',
      confirmPassword: '',
    },
  })

  async function handleRequestPasswordRecover({ password }: ResetPasswordData) {
    let result: ActionResponse

    try {
      result = await resetPasswordAction({ code, password })
    } catch {
      toast.error('Something went wrong')
      return
    }

    if (!result.success) {
      toast.error(result.message)
      return
    }

    toast.success(result.message)

    reset()
    router.replace('/auth/sign-in')
  }

  return (
    <form
      onSubmit={handleSubmit(handleRequestPasswordRecover)}
      className="space-y-4"
    >
      <div className="space-y-1">
        <Label>New password</Label>
        <PasswordInput
          placeholder="• • • • • • • •"
          disabled={isSubmitting}
          {...register('password')}
        />
        {errors.password && (
          <ErrorMessage>{errors.password.message}</ErrorMessage>
        )}
      </div>

      <div className="space-y-1">
        <Label>Confirm new password</Label>
        <PasswordInput
          placeholder="• • • • • • • •"
          disabled={isSubmitting}
          {...register('confirmPassword')}
        />
        {errors.confirmPassword && (
          <ErrorMessage>{errors.confirmPassword.message}</ErrorMessage>
        )}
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
            Change password
            <ArrowRight className="size-4" />
          </>
        )}
      </Button>
    </form>
  )
}
