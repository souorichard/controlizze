'use client'

import type { Role } from '@controlizze/rbac'
import { Check, ChevronDown, CirclePlus } from 'lucide-react'
import Link from 'next/link'
import { getInitials } from '@/utils/get-initials'
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu'

interface OrganizationSwitcherProps {
  currentOrg:
    | {
        id: string
        name: string
        slug: string
        avatarUrl: string | null
        role: Role
      }
    | undefined
  orgs: {
    id: string
    name: string
    slug: string
    avatarUrl: string | null
    role: Role
  }[]
}

export function OrganizationSwitcher({
  currentOrg,
  orgs,
}: OrganizationSwitcherProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="group flex h-8 w-50 items-center gap-2 bg-surface border rounded-md px-3 text-sm font-medium outline-none cursor-pointer focus-visible:ring-2 focus-visible:ring-primary sm:w-56">
        {currentOrg ? (
          <>
            <Avatar className="size-4 mr-1 rounded-sm">
              {currentOrg.avatarUrl && (
                <AvatarImage
                  src={currentOrg.avatarUrl as string}
                  className="rounded-sm"
                />
              )}
              <AvatarFallback className="rounded-sm text-xs">
                {getInitials(currentOrg.name)}
              </AvatarFallback>
            </Avatar>
            <span className="truncate">{currentOrg.name}</span>
          </>
        ) : (
          <span className="text-muted-foreground truncate">
            Select an organization
          </span>
        )}
        <ChevronDown className="size-3 ml-auto text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        sideOffset={12}
        className="w-50 sm:w-56"
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel>Organization(s)</DropdownMenuLabel>

          {orgs.length > 0 ? (
            orgs.map((org) => (
              <DropdownMenuItem key={org.id} asChild>
                <Link href={`/orgs/${org.slug}/overview`}>
                  <Avatar className="size-4 rounded-sm">
                    {org.avatarUrl && (
                      <AvatarImage src={org.avatarUrl} className="rounded-sm" />
                    )}
                    <AvatarFallback className="rounded-sm text-xs">
                      {getInitials(org.name)}
                    </AvatarFallback>
                  </Avatar>

                  <span className="line-clamp-1">{org.name}</span>

                  {org.slug === currentOrg?.slug && (
                    <Check className="size-4 ml-auto text-primary" />
                  )}
                </Link>
              </DropdownMenuItem>
            ))
          ) : (
            <DropdownMenuItem className="justify-center" disabled>
              <span className="text-muted-foreground">
                No organizations yet
              </span>
            </DropdownMenuItem>
          )}
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        <DropdownMenuItem asChild>
          <Link href="/create-org">
            <CirclePlus className="size-4 text-primary" />
            Create organization
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
