import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { Separator } from '@/components/ui/separator'
import { SocialLogins } from '../_components/social-logins'
import { SignInForm } from './_components/sign-in-form'

export const metadata: Metadata = {
  title: 'Access your account',
}

const notices = new Map([
  ['sign-in-cancelled', 'Sign-in was cancelled.'],
  ['sign-in-expired', 'This sign-in attempt has expired. Please try again.'],
  ['sign-in-failed', 'We could not sign you in. Please try again.'],
  ['use-original-sign-in', 'Please sign in with your original sign-in method.'],
])

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string | string[] }>
}) {
  const { notice } = await searchParams
  const message = typeof notice === 'string' ? notices.get(notice) : undefined
  return (
    <div className="max-w-lg w-full space-y-10">
      <div className="space-y-2">
        <h1 className="text-2xl font-medium tracking-wide md:text-4xl">
          Welcome back!
        </h1>
        <p className="text-sm text-muted-foreground">
          Access your account and continue to take control of your financial
          life
        </p>
      </div>

      {message && (
        <p role="status" className="text-sm text-muted-foreground">
          {message}
        </p>
      )}

      <div className="space-y-6">
        <SocialLogins />

        <div className="flex items-center gap-3">
          <Separator className="flex-1" />
          <span className="text-xs text-muted-foreground">
            or continue with
          </span>
          <Separator className="flex-1" />
        </div>

        <Suspense>
          <SignInForm />
        </Suspense>

        <p className="text-xs text-muted-foreground text-center">
          Don't have an account?{' '}
          <Link
            href="/auth/sign-up"
            className="text-primary transition-colors hover:text-primary/80"
          >
            Create one!
          </Link>
        </p>
      </div>
    </div>
  )
}
