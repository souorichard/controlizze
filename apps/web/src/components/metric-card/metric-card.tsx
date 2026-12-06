import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

interface MetricCardProps extends ComponentProps<'div'> {}

export function MetricCard({ className, ...props }: MetricCardProps) {
  return (
    <div
      data-slot="metric-card"
      className={cn(
        'bg-card/60 border rounded-xl transition-colors hover:bg-surface',
        className,
      )}
      {...props}
    />
  )
}

export function MetricCardHeader({
  className,
  ...props
}: ComponentProps<'div'>) {
  return (
    <div
      data-slot="metric-card-header"
      className={cn('px-5 pt-5 pb-3 flex items-center gap-3', className)}
      {...props}
    />
  )
}

export function MetricCardLabel({ className, ...props }: ComponentProps<'p'>) {
  return (
    <p
      data-slot="metric-card-label"
      className={cn('text-sm font-medium text-muted-foreground', className)}
      {...props}
    />
  )
}

interface MetricCardIconProps extends ComponentProps<'div'> {
  variant?: 'default' | 'success' | 'danger' | 'warning' | 'loading'
}

export function MetricCardIcon({
  variant = 'default',
  className,
  ...props
}: MetricCardIconProps) {
  return (
    <div
      data-slot="metric-card-icon"
      data-variant={variant}
      className={cn(
        'ml-auto size-7 flex items-center justify-center rounded-md',
        '[&_svg]:size-3.5',
        'data-[variant=default]:bg-foreground/10',
        'data-[variant=default]:[&_svg]:text-foreground',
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

export function MetricCardContent({
  className,
  ...props
}: ComponentProps<'div'>) {
  return (
    <div
      data-slot="metric-card-content"
      className={cn('px-5 pb-5 space-y-1', className)}
      {...props}
    />
  )
}

interface MetricCardValueProps extends ComponentProps<'p'> {
  variant?: 'default' | 'success' | 'danger' | 'warning'
}

export function MetricCardValue({
  variant = 'default',
  className,
  ...props
}: MetricCardValueProps) {
  return (
    <p
      data-slot="metric-card-value"
      data-variant={variant}
      className={cn(
        'text-2xl font-semibold',
        'data-[variant=default]:text-foreground',
        'data-[variant=success]:text-success',
        'data-[variant=danger]:text-danger',
        'data-[variant=warning]:text-warning',
        className,
      )}
      {...props}
    />
  )
}

export function MetricCardDescription({
  className,
  ...props
}: ComponentProps<'p'>) {
  return (
    <p
      data-slot="metric-card-description"
      className={cn('text-xs text-muted-foreground', className)}
      {...props}
    />
  )
}
