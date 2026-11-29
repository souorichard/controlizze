import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { VerifyEmailWrapper } from './_components/verify-email-wrapper'

export const metadata: Metadata = {
  title: 'Verify your email',
}

interface VerifyEmailPageProps {
  searchParams: Promise<{
    code?: string | string[]
    required?: string | string[]
  }>
}

export default async function VerifyEmailPage({
  searchParams,
}: VerifyEmailPageProps) {
  const { code, required } = await searchParams

  if (typeof code !== 'string' || !code) {
    if (required !== '1') {
      redirect('/auth/sign-in')
    }

    return (
      <div className="flex min-h-screen items-center justify-center p-10">
        <div className="max-w-xl space-y-3 text-center">
          <h1 className="text-2xl font-medium tracking-wide">
            Verify your email to continue
          </h1>
          <p className="text-muted-foreground">
            Check your inbox and open the verification link to access your
            account.
          </p>
          <Link
            href="/api/auth/sign-out"
            prefetch={false}
            className="underline"
          >
            Back to sign in
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="h-screen p-10 flex justify-center items-center">
      <VerifyEmailWrapper code={code} />
    </div>
  )
}
