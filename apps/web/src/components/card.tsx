import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

interface CardProps extends ComponentProps<'div'> {}

export function Card({ className, ...props }: CardProps) {
  return (
    <div
      data-slot="card"
      className={cn('bg-card/60 border rounded-xl overflow-hidden', className)}
      {...props}
    />
  )
}

interface CardHeaderProps extends ComponentProps<'div'> {
  bordered?: boolean
}

export function CardHeader({ className, bordered, ...props }: CardHeaderProps) {
  return (
    <div
      data-slot="card-header"
      className={cn(
        'p-5 flex items-center gap-3',
        bordered && 'border-b',
        className,
      )}
      {...props}
    />
  )
}

export function CardTitle({ className, ...props }: ComponentProps<'h3'>) {
  return (
    <h3
      data-slot="card-title"
      className={cn('text-sm font-medium', className)}
      {...props}
    />
  )
}

interface CardContentProps extends ComponentProps<'div'> {
  flush?: boolean
}

export function CardContent({
  className,
  flush = false,
  ...props
}: CardContentProps) {
  return (
    <div
      data-slot="card-content"
      className={cn(!flush && 'px-5 pb-5', className)}
      {...props}
    />
  )
}

export function CardFooter({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-footer"
      className={cn(
        'px-5 py-4 flex items-center gap-3 bg-card/85 border-t',
        className,
      )}
      {...props}
    />
  )
}
