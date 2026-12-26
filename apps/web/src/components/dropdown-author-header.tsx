import { UserRound } from 'lucide-react'
import { getInitials } from '@/utils/get-initials'
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar'
import { DropdownMenuLabel, DropdownMenuSeparator } from './ui/dropdown-menu'

interface DropdownAuthorHeaderProps {
  author: {
    id: string
    name: string | null
    avatarUrl: string | null
  } | null
  currentUserId: string
}

export function DropdownAuthorHeader({
  author,
  currentUserId,
}: DropdownAuthorHeaderProps) {
  const name = author?.name?.trim()
  const label = author ? name || 'Unnamed user' : 'Author unavailable'
  const initials = name && getInitials(name.replace(/\s+/g, ' '))
  const isCurrentUser = author?.id === currentUserId

  return (
    <>
      <DropdownMenuLabel className="flex items-center gap-3">
        <Avatar aria-hidden="true">
          <AvatarImage src={author?.avatarUrl ?? undefined} alt="" />
          <AvatarFallback>
            {initials || <UserRound className="size-4" />}
          </AvatarFallback>
        </Avatar>

        <div className="min-w-0 flex-1">
          <p className="text-xs font-normal text-muted-foreground">
            Created by
          </p>
          <div className="flex min-w-0 items-baseline gap-1">
            <span
              className="truncate text-sm font-medium text-popover-foreground"
              title={label}
            >
              {label}
            </span>
            {isCurrentUser && (
              <span className="shrink-0 text-xs font-normal text-muted-foreground">
                (You)
              </span>
            )}
          </div>
        </div>
      </DropdownMenuLabel>

      <DropdownMenuSeparator />
    </>
  )
}
