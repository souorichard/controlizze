'use client'

import {
  BadgeDollarSign,
  LayoutDashboard,
  LogOut,
  Repeat,
  Tags,
  UserRound,
} from 'lucide-react'
import Link from 'next/link'
import type { GetAccountResponse } from '@/http/users/get-account'
import { getInitials } from '@/utils/get-initials'
import type { OrganizationLink } from '@/utils/organization-navigation'
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar'
import { Button } from './ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu'

interface AccountMenuProps {
  user: GetAccountResponse['user']
  organizationLinks: OrganizationLink[]
}

const organizationIcons = {
  organization: null,
  overview: LayoutDashboard,
  transactions: BadgeDollarSign,
  recurrences: Repeat,
  categories: Tags,
}

const nonLetter = new RegExp(String.raw`[^\p{L}]`, 'gu')

export function AccountMenu({ user, organizationLinks }: AccountMenuProps) {
  const iconStyle = 'size-4 text-muted-foreground'
  const name = user.name?.trim()
  const initials =
    name && getInitials(name.replace(/\s+/g, ' ')).replace(nonLetter, '')
  const avatar = (
    <Avatar aria-hidden="true">
      <AvatarImage src={user.avatarUrl ?? undefined} alt="" />
      <AvatarFallback>
        {initials || <UserRound className="size-4" />}
      </AvatarFallback>
    </Avatar>
  )

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="border-0 p-0 focus-visible:ring-2 focus-visible:ring-primary"
          aria-label="Account menu"
        >
          {avatar}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <div className="p-2 flex items-center gap-3 outline-none">
          {avatar}
          <div className="min-w-0 flex flex-col">
            <span className="text-xs font-medium truncate">
              {name || 'Unknown user'}
            </span>
            <span className="text-xs text-muted-foreground truncate">
              {user.email}
            </span>
          </div>
        </div>

        <DropdownMenuSeparator />

        <div className="space-y-4">
          <DropdownMenuGroup>
            {organizationLinks.map(({ id, href, label }) => {
              const Icon = organizationIcons[id]
              return (
                <DropdownMenuItem key={id} asChild>
                  <Link href={href}>
                    {Icon && <Icon className={iconStyle} />}
                    {label}
                  </Link>
                </DropdownMenuItem>
              )
            })}
            {organizationLinks.length > 0 && <DropdownMenuSeparator />}

            <DropdownMenuItem variant="destructive" asChild>
              <a href="/api/auth/sign-out">
                <LogOut className={iconStyle} />
                Log out
              </a>
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
