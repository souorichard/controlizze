import { CircleAlert } from 'lucide-react'
import type { ComponentProps } from 'react'
import { Card, CardContent } from '@/components/card'
import {
  ContentState,
  ContentStateContent,
  ContentStateIcon,
  ContentStateMessage,
} from '@/components/content-state'
import { List } from '@/components/list'
import { RecurrenceListItem } from '@/components/recurrence-list-item/recurrence-list-item'
import { RecurrenceListItemSkeleton } from '@/components/recurrence-list-item/recurrence-list-item-skeleton'
// import { RecurrenceListItemSkeleton } from '@/components/recurrence-list-item/recurrence-list-item-skeleton'
import type { Recurrence } from '@/interfaces/recurrence'
import { RecurrenceActions } from './recurrence-actions'

interface RecurrenceListProps extends ComponentProps<'div'> {
  recurrences: Recurrence[] | undefined
  isLoading?: boolean
  isError?: boolean
}

export function RecurrenceList({
  className,
  recurrences,
  isLoading,
  isError,
  ...props
}: RecurrenceListProps) {
  const isEmpty = !isLoading && !isError && recurrences?.length === 0

  return (
    <Card className={className} {...props}>
      <CardContent flush>
        {isLoading ? (
          Array.from({ length: 10 }).map((_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: This is a skeleton component, so using the index as a key is acceptable here.
            <RecurrenceListItemSkeleton key={i} showActions />
          ))
        ) : isError ? (
          <ContentState className="h-62.5">
            <ContentStateContent>
              <ContentStateIcon variant="danger">
                <CircleAlert />
              </ContentStateIcon>

              <ContentStateMessage>Something went wrong</ContentStateMessage>
            </ContentStateContent>
          </ContentState>
        ) : isEmpty ? (
          <ContentState className="h-62.5">
            <ContentStateContent>
              <ContentStateIcon>
                <CircleAlert />
              </ContentStateIcon>

              <ContentStateMessage>No recurrences yet</ContentStateMessage>
            </ContentStateContent>
          </ContentState>
        ) : (
          <List>
            {recurrences?.map((recurrence) => (
              <RecurrenceListItem
                key={recurrence.id}
                recurrence={recurrence}
                actions={
                  <RecurrenceActions
                    recurrenceId={recurrence.id}
                    recurrenceStatus={recurrence.status}
                    isScheduleEnded={recurrence.isScheduleEnded}
                  />
                }
              />
            ))}
          </List>
        )}
      </CardContent>
    </Card>
  )
}
