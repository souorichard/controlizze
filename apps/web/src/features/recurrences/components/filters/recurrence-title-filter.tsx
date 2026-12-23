import { Search } from 'lucide-react'
import { type ComponentProps, useId } from 'react'
import { ErrorMessage } from '@/components/error-message'
import { Input } from '@/components/ui/input'

interface RecurrenceTitleFilterProps extends ComponentProps<typeof Input> {
  error?: string
}

export function RecurrenceTitleFilter({
  error,
  ...props
}: RecurrenceTitleFilterProps) {
  const errorId = useId()
  return (
    <div className="space-y-1">
      <Input
        aria-label="Search recurrences"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        placeholder="Search recurrences..."
        startAdornment={<Search className="size-4 text-muted-foreground" />}
        {...props}
      />
      {error && (
        <div id={errorId}>
          <ErrorMessage>{error}</ErrorMessage>
        </div>
      )}
    </div>
  )
}
