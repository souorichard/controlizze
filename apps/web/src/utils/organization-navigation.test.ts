import { expect, it } from 'vitest'
import {
  getOrganizationHome,
  getOrganizationRoleLabel,
} from './organization-navigation'

it('displays ownership separately from the admin role', () => {
  expect(getOrganizationRoleLabel({ role: 'admin', isOwner: true })).toBe(
    'Owner',
  )
  expect(getOrganizationRoleLabel({ role: 'admin', isOwner: false })).toBe(
    'Admin',
  )
})

it('sends Billing to organization details and financial roles to Overview', () => {
  expect(getOrganizationHome({ slug: 'acme', role: 'billing' })).toBe(
    '/orgs/acme',
  )
  expect(getOrganizationHome({ slug: 'acme', role: 'admin' })).toBe(
    '/orgs/acme/overview',
  )
  expect(getOrganizationHome({ slug: 'acme', role: 'member' })).toBe(
    '/orgs/acme/overview',
  )
})
