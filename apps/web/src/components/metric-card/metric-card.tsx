import { CircleAlert, RefreshCw } from 'lucide-react'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'
import {
  ContentState,
  ContentStateContent,
  ContentStateIcon,
  ContentStateMessage,
} from '../content-state'
import { Button } from '../ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '../ui/tooltip'
import { MetricCardSkeleton } from './metric-card-skeleton'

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

interface MetricCardRetryProps {
  onRetry: () => void
}

export function MetricCardRetry({ onRetry }: MetricCardRetryProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-7 text-muted-foreground"
          onClick={() => onRetry()}
          aria-label="Try again"
        >
          <RefreshCw className="size-3.5" />
        </Button>
      </TooltipTrigger>

      <TooltipContent>Try again</TooltipContent>
    </Tooltip>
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

interface MetricCardContentProps extends ComponentProps<'div'> {
  isLoading?: boolean
  isError?: boolean
  isEmpty?: boolean
  emptyMessage?: string
}

export function MetricCardContent({
  className,
  isLoading,
  isError,
  isEmpty,
  emptyMessage = 'No data available',
  children,
  ...props
}: MetricCardContentProps) {
  function renderContent() {
    if (isLoading) {
      return <MetricCardSkeleton />
    }

    if (isError) {
      return (
        <ContentState className="h-auto">
          <ContentStateContent>
            <ContentStateIcon variant="danger">
              <CircleAlert />
            </ContentStateIcon>

            <ContentStateMessage>Something went wrong</ContentStateMessage>
          </ContentStateContent>
        </ContentState>
      )
    }

    if (isEmpty) {
      return (
        <ContentState className="h-auto">
          <ContentStateContent>
            <ContentStateIcon>
              <CircleAlert />
            </ContentStateIcon>

            <ContentStateMessage>{emptyMessage}</ContentStateMessage>
          </ContentStateContent>
        </ContentState>
      )
    }

    return children
  }

  return (
    <div
      data-slot="metric-card-content"
      className={cn('px-5 pb-5', className)}
      {...props}
    >
      {renderContent()}
    </div>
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

interface MetricCardDiffProps extends ComponentProps<'span'> {
  value: number | null | undefined
  inverted?: boolean
}

export function MetricCardDiff({
  value,
  inverted = false,
  className,
  ...props
}: MetricCardDiffProps) {
  const direction = inverted ? -(value ?? 0) : (value ?? 0)

  const formattedValue =
    value == null
      ? '--%'
      : `${value.toLocaleString('pt-BR', {
          maximumFractionDigits: 1,
          signDisplay: 'exceptZero',
        })}%`

  return (
    <span
      data-slot="metric-card-diff"
      className={cn(
        'font-medium tracking-wide',
        direction > 0 && 'text-success',
        direction < 0 && 'text-danger',
        direction === 0 && 'text-muted-foreground',
        className,
      )}
      {...props}
    >
      {formattedValue}
    </span>
  )
}
