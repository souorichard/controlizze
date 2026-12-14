import { Search } from 'lucide-react'
import { type ComponentProps, useEffect, useState } from 'react'
import { useDebouncedCallback } from 'use-debounce'
import { Input } from '@/components/ui/input'

interface CategoryNameFilterProps extends ComponentProps<typeof Input> {
  value: string
  onValueChange: (value: string) => void
}

export function CategoryNameFilter({
  value,
  onValueChange,
  ...props
}: CategoryNameFilterProps) {
  const [name, setName] = useState(value)

  const debounced = useDebouncedCallback(onValueChange, 500)

  useEffect(() => {
    debounced.cancel()
    setName(value)
  }, [value, debounced])

  useEffect(() => {
    return () => debounced.cancel()
  }, [debounced])

  return (
    <Input
      value={name}
      onChange={(event) => {
        setName(event.target.value)
        debounced(event.target.value)
      }}
      placeholder="Search categories..."
      startAdornment={<Search className="size-4 text-muted-foreground" />}
      {...props}
    />
  )
}
