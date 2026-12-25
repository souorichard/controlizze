import type { OrganizationLink } from '@/utils/organization-navigation'
import { NavLink } from './nav-link'

export function Tabs({ links }: { links: OrganizationLink[] }) {
  return (
    <nav className="mx-auto hidden lg:flex w-full max-w-7xl items-center gap-6">
      {links.map(({ id, href, label }) => (
        <NavLink key={id} href={href}>
          <span className="group-data-[current=false]:hidden md:group-data-[current=false]:inline">
            {label}
          </span>
        </NavLink>
      ))}
    </nav>
  )
}
