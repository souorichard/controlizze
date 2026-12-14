import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export function ContentState({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="content-state"
      className={cn(
        'h-62.5 flex flex-col items-center justify-center gap-3 rounded-md bg-popover/80 px-5 py-3',
        className,
      )}
      {...props}
    />
  )
}

export function ContentStateContent({
  className,
  ...props
}: ComponentProps<'div'>) {
  return (
    <div
      data-slot="content-state-content"
      className={cn('flex items-center justify-center gap-2', className)}
      {...props}
    />
  )
}

interface ContentStateIconProps extends ComponentProps<'div'> {
  variant?: 'default' | 'success' | 'danger' | 'warning' | 'loading'
}

export function ContentStateIcon({
  variant = 'default',
  className,
  ...props
}: ContentStateIconProps) {
  return (
    <div
      data-slot="content-state-icon"
      data-variant={variant}
      className={cn(
        'flex size-7 shrink-0 items-center justify-center rounded-md',
        '[&_svg]:size-3.5',
        'data-[variant=default]:bg-primary/10',
        'data-[variant=default]:[&_svg]:text-primary',
        'data-[variant=success]:bg-success/10',
        'data-[variant=success]:[&_svg]:text-success',
        'data-[variant=danger]:bg-danger/10',
        'data-[variant=danger]:[&_svg]:text-danger',
        'data-[variant=warning]:bg-warning/10',
        'data-[variant=warning]:[&_svg]:text-warning',
        'data-[variant=loading]:bg-muted-foreground/10',
        'data-[variant=loading]:[&_svg]:text-muted-foreground',
        className,
      )}
      {...props}
    />
  )
}

export function ContentStateMessage({
  className,
  ...props
}: ComponentProps<'p'>) {
  return (
    <p
      data-slot="content-state-message"
      className={cn('text-sm text-muted-foreground', className)}
      {...props}
    />
  )
}
