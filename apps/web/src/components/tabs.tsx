import { getOrganizationAccess } from '@/utils/auth'

import { NavLink } from './nav-link'

export async function Tabs({ slug: currentOrganization }: { slug: string }) {
  const { permissions, subject } =
    await getOrganizationAccess(currentOrganization)

  const canReadTransactions = permissions.can('read', 'Transaction')
  const canReadRecurringTransactions = permissions.can('read', 'Recurrence')
  const canReadCategories = permissions.can('read', 'Category')

  const canUpdateOrganization = permissions.can('update', subject)
  const canReadMembers = permissions.can('read', 'Member')

  return (
    <nav className="mx-auto hidden lg:flex w-full max-w-7xl items-center gap-6">
      {canReadTransactions ? (
        <NavLink href={`/orgs/${currentOrganization}/overview`}>
          {/* <LayoutDashboard className="size-4" /> */}
          <span className="group-data-[current=false]:hidden md:group-data-[current=false]:inline">
            Overview
          </span>
        </NavLink>
      ) : (
        <NavLink href={`/orgs/${currentOrganization}`}>Organization</NavLink>
      )}

      {canReadTransactions && (
        <NavLink href={`/orgs/${currentOrganization}/transactions`}>
          {/* <BadgeDollarSign className="size-4" /> */}
          <span className="group-data-[current=false]:hidden md:group-data-[current=false]:inline">
            Transactions
          </span>
        </NavLink>
      )}

      {canReadRecurringTransactions && (
        <NavLink href={`/orgs/${currentOrganization}/recurrences`}>
          {/* <Repeat className="size-4" /> */}
          <span className="group-data-[current=false]:hidden md:group-data-[current=false]:inline">
            Recurrences
          </span>
        </NavLink>
      )}

      {canReadCategories && (
        <NavLink href={`/orgs/${currentOrganization}/categories`}>
          {/* <Tags className="size-4" /> */}
          <span className="group-data-[current=false]:hidden md:group-data-[current=false]:inline">
            Categories
          </span>
        </NavLink>
      )}

      {(canUpdateOrganization || canReadMembers) && (
        <NavLink href={`/orgs/${currentOrganization}/settings`}>
          {/* <Settings className="size-4" /> */}
          <span className="group-data-[current=false]:hidden md:group-data-[current=false]:inline">
            Settings
          </span>
        </NavLink>
      )}
    </nav>
  )
}
