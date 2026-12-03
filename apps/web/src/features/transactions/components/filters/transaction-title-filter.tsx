import { Search } from 'lucide-react'
import { type ComponentProps, useEffect, useState } from 'react'
import { useDebouncedCallback } from 'use-debounce'
import { Input } from '@/components/ui/input'

interface TransactionTitleFilterProps extends ComponentProps<typeof Input> {
  value: string
  onValueChange: (value: string) => void
}

export function TransactionTitleFilter({
  value,
  onValueChange,
  ...props
}: TransactionTitleFilterProps) {
  const [title, setTitle] = useState(value)

  const debounced = useDebouncedCallback(onValueChange, 500)

  useEffect(() => {
    debounced.cancel()
    setTitle(value)
  }, [value, debounced])

  useEffect(() => {
    return () => debounced.cancel()
  }, [debounced])

  return (
    <Input
      value={title}
      onChange={(event) => {
        setTitle(event.target.value)
        debounced(event.target.value)
      }}
      placeholder="Search transactions..."
      startAdornment={<Search className="size-4 text-muted-foreground" />}
      {...props}
    />
  )
}
