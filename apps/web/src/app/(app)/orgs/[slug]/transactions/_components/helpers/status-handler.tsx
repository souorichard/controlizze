import { CircleCheck, CircleX, Loader } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import type { TransactionStatus } from '@/interfaces/transaction'

interface StatusHandlerProps {
  status: TransactionStatus
}

export function statusHandler({ status }: StatusHandlerProps) {
  switch (status) {
    case 'pending':
      return (
        <Badge variant="outline" className="gap-1.5">
          <Loader className="text-foreground" />
          Pending
        </Badge>
      )
    case 'paid':
      return (
        <Badge variant="outline" className="gap-1.5 ">
          <CircleCheck className="text-emerald-500" />
          Paid
        </Badge>
      )
    case 'canceled':
      return (
        <Badge variant="outline" className="gap-1.5">
          <CircleX className="text-destructive" />
          Canceled
        </Badge>
      )
  }
}
