'use client'

import { CircleCheck, CircleX, Loader2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import type { ActionResponse } from '@/interfaces/action'
import { verifyEmailAction } from '../actions'

interface VerifyEmailWrapperProps {
  code: string
}

export function VerifyEmailWrapper({ code }: VerifyEmailWrapperProps) {
  const router = useRouter()
  const [status, setStatus] = useState<
    'success' | 'loading' | { message: string }
  >('loading')

  useEffect(() => {
    const verifyEmailFunction = async () => {
      let result: ActionResponse

      try {
        result = await verifyEmailAction({ code })
      } catch {
        setStatus({ message: 'Something went wrong' })
        return
      }

      if (!result.success) {
        setStatus({ message: result.message })
        return
      }

      setStatus('success')

      setTimeout(() => {
        router.push('/auth/sign-in')
      }, 2000)
    }

    void verifyEmailFunction()
  }, [code, router])

  if (status === 'loading') {
    return (
      <div className="flex flex-col justify-center items-center gap-5">
        <Loader2 className="size-16 animate-spin text-primary" />

        <div className="max-w-xl w-full space-y-3 text-center">
          <h1 className="text-2xl font-medium tracking-wide">
            Verifying your email...
          </h1>
          <p className="text-sm text-muted-foreground md:text-base">
            Please wait, we are verifying your email
          </p>
        </div>
      </div>
    )
  }

  if (status === 'success') {
    return (
      <div className="flex flex-col justify-center items-center gap-5">
        <CircleCheck className="size-16 text-success" />

        <div className="max-w-xl w-full space-y-3 text-center">
          <h1 className="text-2xl font-medium tracking-wide">
            Email verified successfully!
          </h1>
          <p className="text-muted-foreground">
            Please wait while we redirect you.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col justify-center items-center gap-5">
      <CircleX className="size-16 text-danger" />

      <div className="max-w-xl w-full space-y-3 text-center">
        <h1 className="text-2xl font-medium tracking-wide">
          There was an error verifying your email
        </h1>
        <p className="text-muted-foreground">{status.message}</p>
      </div>
    </div>
  )
}
