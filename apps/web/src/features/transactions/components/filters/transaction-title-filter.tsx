import { Search } from 'lucide-react'
import { Input } from '@/components/ui/input'

export function TransactionTitleFilter() {
  return (
    <Input
      placeholder="Search transactions..."
      startAdornment={<Search className="size-4 text-muted-foreground" />}
    />
  )
}
