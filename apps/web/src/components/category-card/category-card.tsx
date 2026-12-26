import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export function CategoryCard({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="category-card"
      className={cn(
        'group bg-card/60 border rounded-xl overflow-hidden',
        className,
      )}
      {...props}
    />
  )
}

export function CategoryCardHeader({
  className,
  ...props
}: ComponentProps<'div'>) {
  return (
    <div
      data-slot="category-card-header"
      className={cn(
        'px-5 pt-5 pb-3 flex min-h-15 items-center gap-2',
        className,
      )}
      {...props}
    />
  )
}

export function CategoryCardIndicator({
  className,
  ...props
}: ComponentProps<'span'>) {
  return (
    <span
      data-slot="category-card-indicator"
      aria-hidden="true"
      className={cn('size-2 shrink-0 rounded-full', className)}
      {...props}
    />
  )
}

export function CategoryCardTitle({
  className,
  ...props
}: ComponentProps<'h3'>) {
  return (
    <h3
      data-slot="category-card-title"
      className={cn('min-w-0 text-sm font-medium truncate', className)}
      {...props}
    />
  )
}

export function CategoryCardContent({
  className,
  ...props
}: ComponentProps<'div'>) {
  return (
    <div
      data-slot="category-card-content"
      className={cn('px-5 pb-5', className)}
      {...props}
    />
  )
}

export function CategoryCardDescription({
  className,
  ...props
}: ComponentProps<'p'>) {
  return (
    <p
      data-slot="category-card-description"
      className={cn(
        'flex items-baseline gap-1 text-sm text-muted-foreground',
        className,
      )}
      {...props}
    />
  )
}

export function CategoryCardValue({
  className,
  ...props
}: ComponentProps<'span'>) {
  return (
    <span
      data-slot="category-card-value"
      className={cn('text-2xl font-medium text-foreground', className)}
      {...props}
    />
  )
}

export function CategoryCardFooter({
  className,
  ...props
}: ComponentProps<'div'>) {
  return (
    <div
      data-slot="category-card-footer"
      className={cn(
        'px-5 py-3 flex flex-wrap items-center gap-3 bg-card/85 border-t',
        className,
      )}
      {...props}
    />
  )
}

export function CategoryCardStats({
  className,
  ...props
}: ComponentProps<'div'>) {
  return (
    <div
      data-slot="category-card-stats"
      className={cn('flex min-h-5.5 items-center gap-3', className)}
      {...props}
    />
  )
}

export function CategoryCardStat({
  className,
  ...props
}: ComponentProps<'span'>) {
  return (
    <span
      data-slot="category-card-stat"
      className={cn(
        'inline-flex items-center gap-1.5 text-xs [&>svg]:size-3.5',
        className,
      )}
      {...props}
    />
  )
}
