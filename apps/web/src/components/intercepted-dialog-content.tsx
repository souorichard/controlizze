'use client'

import { XIcon } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { Dialog as DialogPrimitive } from 'radix-ui'
import {
  type ComponentProps,
  createContext,
  type PropsWithChildren,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react'

import { cn } from '@/lib/utils'
import { Button } from './ui/button'
import { Dialog, DialogOverlay, DialogPortal } from './ui/dialog'

const InterceptedDialogContext = createContext<{
  close: () => void
  isSubmitting: boolean
  setIsSubmitting: (isSubmitting: boolean) => void
} | null>(null)

export function InterceptedDialog({ children }: PropsWithChildren) {
  const router = useRouter()
  const isClosing = useRef(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  function close() {
    if (isClosing.current) return
    isClosing.current = true
    router.back()
  }

  return (
    <InterceptedDialogContext value={{ close, isSubmitting, setIsSubmitting }}>
      <Dialog
        open
        onOpenChange={(open) => {
          if (!open && !isSubmitting) close()
        }}
      >
        <InterceptedDialogContent
          onPointerDownOutside={(event) => event.preventDefault()}
        >
          {children}
        </InterceptedDialogContent>
      </Dialog>
    </InterceptedDialogContext>
  )
}

export function useInterceptedDialogClose(isSubmitting: boolean) {
  const dialog = useContext(InterceptedDialogContext)
  const setIsSubmitting = dialog?.setIsSubmitting

  useEffect(() => {
    setIsSubmitting?.(isSubmitting)
  }, [isSubmitting, setIsSubmitting])

  return dialog?.close
}

export function InterceptedDialogContent({
  className,
  children,
  showCloseButton = true,
  ...props
}: ComponentProps<typeof DialogPrimitive.Content> & {
  showCloseButton?: boolean
}) {
  const router = useRouter()
  const dialog = useContext(InterceptedDialogContext)

  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        className={cn(
          'fixed top-1/2 left-1/2 z-50 grid w-full max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 gap-4 rounded-xl bg-popover p-5 text-sm text-popover-foreground ring-1 ring-foreground/10 duration-100 outline-none sm:max-w-xl data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95',
          className,
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          <DialogPrimitive.Close data-slot="dialog-close" asChild>
            <Button
              variant="ghost"
              className="absolute top-2 right-2"
              size="icon-sm"
              disabled={dialog?.isSubmitting}
              onClick={dialog ? undefined : () => router.back()}
            >
              <XIcon />
              <span className="sr-only">Close</span>
            </Button>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPortal>
  )
}
