import { CircleAlert } from 'lucide-react'
import type { ComponentProps } from 'react'
import { Card, CardContent } from '@/components/card'
import {
  ContentState,
  ContentStateContent,
  ContentStateIcon,
  ContentStateMessage,
} from '@/components/content-state'
import { List, ListItemActions } from '@/components/list'
import { RecurrenceListItem } from '@/components/recurrence-list-item/recurrence-list-item'
import { RecurrenceListItemSkeleton } from '@/components/recurrence-list-item/recurrence-list-item-skeleton'
// import { RecurrenceListItemSkeleton } from '@/components/recurrence-list-item/recurrence-list-item-skeleton'
import { Skeleton } from '@/components/ui/skeleton'
import type { Recurrence } from '@/interfaces/recurrence'
import { RecurrenceActions } from './recurrence-actions'

interface RecurrenceListProps extends ComponentProps<'div'> {
  canManageRecurrences: boolean
  currentUserId: string
  recurrences: Recurrence[] | undefined
  isLoading?: boolean
  isError?: boolean
}

export function RecurrenceList({
  canManageRecurrences,
  currentUserId,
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
            <RecurrenceListItemSkeleton
              // biome-ignore lint/suspicious/noArrayIndexKey: This is a skeleton component, so using the index as a key is acceptable here.
              key={i}
              actions={
                <ListItemActions>
                  {canManageRecurrences && (
                    <Skeleton className="size-9 rounded-md" />
                  )}
                </ListItemActions>
              }
            />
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
                  <ListItemActions>
                    {canManageRecurrences && (
                      <RecurrenceActions
                        author={recurrence.owner}
                        currentUserId={currentUserId}
                        recurrenceId={recurrence.id}
                        recurrenceStatus={recurrence.status}
                        isScheduleEnded={recurrence.isScheduleEnded}
                      />
                    )}
                  </ListItemActions>
                }
              />
            ))}
          </List>
        )}
      </CardContent>
    </Card>
  )
}
