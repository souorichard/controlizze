'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ComponentProps } from 'react'

interface NavLinkProps extends ComponentProps<typeof Link> {}

export function NavLink(props: NavLinkProps) {
  const pathname = usePathname()

  const isCurrent = pathname.startsWith(props.href.toString())

  return (
    <Link
      data-current={isCurrent}
      className="group flex items-center gap-2 text-muted-foreground data-[current=true]:text-foreground data-[current=true]:after:bg-primary data-[current=false]:hover:text-foreground data data-[current=false]:hover:after:bg-muted relative py-2 text-sm font-medium transition after:absolute after:-bottom-px after:left-0 after:z-10 after:h-px after:w-full after:content-['']"
      {...props}
    />
  )
}
