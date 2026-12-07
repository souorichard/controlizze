'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight, Loader2, Mail, User } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { ErrorMessage } from '@/components/error-message'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { ActionResponse } from '@/interfaces/action'
import { PasswordInput } from '../../_components/password-input'
import { signUp } from '../actions'
import { type SignUpData, signUpSchema } from '../schemas'

export function SignUpForm() {
  const router = useRouter()

  const {
    reset,
    register,
    handleSubmit,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<SignUpData>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  })

  async function handleSignUp({
    name,
    email,
    password,
    confirmPassword,
  }: SignUpData) {
    let result: ActionResponse

    try {
      result = await signUp({ name, email, password, confirmPassword })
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
    router.replace(`/auth/sign-in?email=${encodeURIComponent(email)}`)
  }

  return (
    <form onSubmit={handleSubmit(handleSignUp)} className="space-y-4">
      <div className="space-y-1">
        <Label>Name</Label>
        <Input
          type="text"
          placeholder="John Doe"
          startAdornment={<User className="size-4 text-muted-foreground" />}
          disabled={isSubmitting}
          {...register('name')}
        />
        {errors.name && <ErrorMessage>{errors.name.message}</ErrorMessage>}
      </div>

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

      <div className="space-y-1">
        <Label>Password</Label>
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
        <Label>Confirm password</Label>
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
            <span>Create my account</span>
            <ArrowRight className="size-4" />
          </>
        )}
      </Button>
    </form>
  )
}
