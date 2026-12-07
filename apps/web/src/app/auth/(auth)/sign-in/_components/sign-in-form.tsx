'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight, Loader2, Mail } from 'lucide-react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { ErrorMessage } from '@/components/error-message'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { ActionResponse } from '@/interfaces/action'
import {
  emailVerificationRequiredUrl,
  isEmailVerificationRequired,
} from '@/utils/email-verification'
import { PasswordInput } from '../../_components/password-input'
import { signIn } from '../actions'
import { type SignInData, signInSchema } from '../schemas'

export function SignInForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [forgotPassword, setForgotPassword] = useState(false)

  const email = searchParams.get('email') ?? ''

  const {
    reset,
    register,
    handleSubmit,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<SignInData>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      email,
      password: '',
    },
  })

  async function handleSignIn({ email, password }: SignInData) {
    let result: ActionResponse

    try {
      result = await signIn({ email, password })
    } catch {
      toast.error('Something went wrong')
      return
    }

    if (!result.success) {
      if (isEmailVerificationRequired(result)) {
        router.push(emailVerificationRequiredUrl)
        return
      }

      setForgotPassword(true)
      toast.error(result.message)
      return
    }

    reset()
    router.replace('/')
  }

  return (
    <form onSubmit={handleSubmit(handleSignIn)} className="space-y-4">
      <div className="space-y-1">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          placeholder="john@example.com"
          startAdornment={<Mail className="size-4 text-muted-foreground" />}
          disabled={isSubmitting}
          {...register('email')}
        />
        {errors.email && <ErrorMessage>{errors.email.message}</ErrorMessage>}
      </div>
      <div className="space-y-1">
        <div className="flex justify-between items-center gap-3">
          <Label htmlFor="password" className="flex-1">
            Password
          </Label>
          {forgotPassword && (
            <Link
              href="/auth/forgot-password"
              className="text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              Forgot your password?
            </Link>
          )}
        </div>
        <PasswordInput
          id="password"
          placeholder="• • • • • • • •"
          disabled={isSubmitting}
          {...register('password')}
        />
        {errors.password && (
          <ErrorMessage>{errors.password.message}</ErrorMessage>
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
            Access account
            <ArrowRight className="size-4" />
          </>
        )}
      </Button>
    </form>
  )
}
