import { defineAbilityFor, organizationSchema } from '@controlizze/rbac'
import { expect, it } from 'vitest'
import {
  getOrganizationLinks,
  getOrganizationPath,
  getOrganizationRoleLabel,
} from './organization-navigation'

const ownerId = '019b76c0-0000-7000-8000-000000000001'
const userId = '019b76c0-0000-7000-8000-000000000002'
const subject = organizationSchema.parse({
  id: '019b76c0-0000-7000-8000-000000000003',
  ownerId,
})

it('displays ownership separately from the admin role', () => {
  expect(getOrganizationRoleLabel({ role: 'admin', isOwner: true })).toBe(
    'Owner',
  )
  expect(getOrganizationRoleLabel({ role: 'admin', isOwner: false })).toBe(
    'Admin',
  )
})

it.each([
  { name: 'owner', role: 'admin', id: ownerId },
  { name: 'non-owner admin', role: 'admin', id: userId },
  { name: 'member', role: 'member', id: userId },
] as const)('provides the financial navigation for $name', ({ id, role }) => {
  const permissions = defineAbilityFor({ id, role }, subject)
  const links = getOrganizationLinks('acme', subject, permissions)

  expect(links).toEqual([
    { id: 'overview', href: '/orgs/acme/overview', label: 'Overview' },
    {
      id: 'transactions',
      href: '/orgs/acme/transactions',
      label: 'Transactions',
    },
    { id: 'recurrences', href: '/orgs/acme/recurrences', label: 'Recurrences' },
    { id: 'categories', href: '/orgs/acme/categories', label: 'Categories' },
  ])
})

it('provides only the organization link for Billing', () => {
  const permissions = defineAbilityFor({ id: userId, role: 'billing' }, subject)

  expect(getOrganizationLinks('acme', subject, permissions)).toEqual([
    { id: 'organization', href: '/orgs/acme', label: 'Organization' },
  ])
})

it('uses the selected slug for the canonical organization path', () => {
  expect(getOrganizationPath('acme')).toBe('/orgs/acme')
  expect(getOrganizationPath('studio')).toBe('/orgs/studio')
})
