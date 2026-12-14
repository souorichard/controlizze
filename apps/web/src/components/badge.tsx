import { cva, type VariantProps } from 'class-variance-authority'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center justify-center gap-1 shrink-0 rounded-full border px-2 py-0.5 text-xs whitespace-nowrap [&>svg]:size-3',
  {
    variants: {
      variant: {
        default: 'bg-primary/10 border-primary/40 text-primary',
        success: 'bg-success/10 border-success/40 text-success',
        danger: 'bg-danger/10 border-danger/40 text-danger',
        warning: 'bg-warning/10 border-warning/40 text-warning',
        info: 'bg-info/10 border-info/40 text-info',
        muted:
          'bg-muted-foreground/10 border-muted-foreground/40 text-muted-foreground',
        outline: 'border-border text-foreground',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

interface BadgeProps
  extends ComponentProps<'span'>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span
      data-slot="badge"
      data-variant={variant ?? 'default'}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { badgeVariants }
