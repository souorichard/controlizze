import { ability, getCurrentOrg } from '@/utils/auth'

import { NavLink } from './nav-link'

export async function Tabs() {
  const currentOrganization = await getCurrentOrg()

  const permissions = await ability()

  const canReadTransactions = permissions?.can('read', 'Transaction')
  const canReadRecurringTransactions = permissions?.can('read', 'Recurrence')
  const canReadCategories = permissions?.can('read', 'Category')

  const canUpdateOrganization = permissions?.can('update', 'Organization')
  const canReadMembers = permissions?.can('read', 'User')

  return (
    <nav className="mx-auto hidden lg:flex w-full max-w-7xl items-center gap-6">
      <NavLink href={`/orgs/${currentOrganization}/overview`}>
        {/* <LayoutDashboard className="size-4" /> */}
        <span className="group-data-[current=false]:hidden md:group-data-[current=false]:inline">
          Overview
        </span>
      </NavLink>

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
