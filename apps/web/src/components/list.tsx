import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export function List({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="list" className={cn('w-full', className)} {...props} />
}

export function ListItem({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="list-item"
      className={cn(
        'group h-15 px-5 flex items-center gap-4 transition-colors not-last:border-b hover:bg-surface',
        className,
      )}
      {...props}
    />
  )
}

export function ListItemLeading({
  className,
  ...props
}: ComponentProps<'div'>) {
  return (
    <div
      data-slot="list-item-leading"
      className={cn('min-w-0 flex-1 flex items-center gap-3', className)}
      {...props}
    />
  )
}

export function ListItemIcon({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="list-item-icon"
      className={cn(
        'size-8 shrink-0 flex items-center justify-center border-2 rounded-md [&_svg]:size-4 [&_svg]:shrink-0',
        className,
      )}
      {...props}
    />
  )
}

export function ListItemContent({
  className,
  ...props
}: ComponentProps<'div'>) {
  return (
    <div
      data-slot="list-item-content"
      className={cn('min-w-0', className)}
      {...props}
    />
  )
}

export function ListItemTitle({ className, ...props }: ComponentProps<'p'>) {
  return (
    <p
      data-slot="list-item-title"
      className={cn('text-sm font-medium truncate', className)}
      {...props}
    />
  )
}

export function ListItemDescription({
  className,
  ...props
}: ComponentProps<'p'>) {
  return (
    <p
      data-slot="list-item-description"
      className={cn('text-xs text-muted-foreground truncate', className)}
      {...props}
    />
  )
}

export function ListItemCell({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="list-item-cell"
      className={cn('shrink-0', className)}
      {...props}
    />
  )
}

export function ListItemActions({
  className,
  ...props
}: ComponentProps<'div'>) {
  return (
    <div
      data-slot="list-item-actions"
      className={cn('flex w-9 shrink-0 items-center justify-center', className)}
      {...props}
    />
  )
}
