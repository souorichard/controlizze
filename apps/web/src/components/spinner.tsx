import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export function Spinner({ className, ...props }: ComponentProps<'svg'>) {
  return (
    <svg
      data-slot="spinner"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      className={cn('size-4 shrink-0', className)}
      aria-hidden="true"
      {...props}
    >
      {Array.from({ length: 8 }, (_, index) => (
        <path
          // biome-ignore lint/suspicious/noArrayIndexKey: This is a static array of 8 items, so using the index as a key is acceptable here.
          key={index}
          d="M12 3v4"
          transform={`rotate(${index * 45} 12 12)`}
          className="animate-spinner"
          style={{
            animationDelay: `${(index - 7) * 100}ms`,
          }}
        />
      ))}
    </svg>
  )
}
