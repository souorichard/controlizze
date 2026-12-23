import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export function Container({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="container"
      className={cn('relative min-h-screen', className)}
      {...props}
    />
  )
}

export function ContainerHeader({
  className,
  ...props
}: ComponentProps<'header'>) {
  return (
    <header
      data-slot="container-header"
      className={cn(
        'sticky top-0 z-40 px-5 pt-5 border-b bg-background/60 backdrop-blur-xl',
        className,
      )}
      {...props}
    />
  )
}

export function ContainerMain({ className, ...props }: ComponentProps<'main'>) {
  return (
    <main
      data-slot="container-main"
      className={cn('px-5 py-8', className)}
      {...props}
    />
  )
}

interface ContainerContentProps extends ComponentProps<'div'> {
  reduced?: boolean
}

export function ContainerContent({
  className,
  reduced = false,
  ...props
}: ContainerContentProps) {
  return (
    <div
      data-slot="container-content"
      className={cn(
        'w-full mx-auto space-y-8',
        reduced ? 'max-w-2xl' : 'max-w-7xl',
        className,
      )}
      {...props}
    />
  )
}

export function ContainerContentHeader({
  className,
  ...props
}: ComponentProps<'div'>) {
  return (
    <div
      data-slot="container-content-header"
      className={cn('flex items-center justify-between gap-4', className)}
      {...props}
    />
  )
}

export function ContainerContentHeading({
  className,
  ...props
}: ComponentProps<'div'>) {
  return (
    <div
      data-slot="container-content-heading"
      className={cn('space-y-1', className)}
      {...props}
    />
  )
}

export function ContainerContentTitle({
  className,
  ...props
}: ComponentProps<'h1'>) {
  return (
    <h1
      data-slot="container-content-title"
      className={cn('text-2xl font-semibold tracking-wide', className)}
      {...props}
    />
  )
}

export function ContainerContentDescription({
  className,
  ...props
}: ComponentProps<'p'>) {
  return (
    <p
      data-slot="container-content-description"
      className={cn('text-sm text-muted-foreground text-pretty', className)}
      {...props}
    />
  )
}
