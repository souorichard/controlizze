import {
  defineAbilityFor,
  organizationSchema,
  recurrenceSchema,
  transactionSchema,
} from '@controlizze/rbac'
import { expect, it } from 'vitest'

const ownerId = '019b76c0-0000-7000-8000-000000000001'
const actorId = '019b76c0-0000-7000-8000-000000000002'
const recordId = '019b76c0-0000-7000-8000-000000000003'
const thirdPartyId = '019b76c0-0000-7000-8000-000000000004'
const organization = organizationSchema.parse({
  id: '019b76c0-0000-7000-8000-000000000005',
  ownerId,
})

it.each([
  {
    profile: 'owner',
    actor: { id: ownerId, role: 'admin' },
    canRead: true,
    canManageAll: true,
    canManageOwnTransaction: true,
  },
  {
    profile: 'non-owner admin',
    actor: { id: actorId, role: 'admin' },
    canRead: true,
    canManageAll: true,
    canManageOwnTransaction: true,
  },
  {
    profile: 'member',
    actor: { id: actorId, role: 'member' },
    canRead: true,
    canManageAll: false,
    canManageOwnTransaction: true,
  },
  {
    profile: 'billing',
    actor: { id: actorId, role: 'billing' },
    canRead: false,
    canManageAll: false,
    canManageOwnTransaction: false,
  },
] as const)('applies the financial RBAC matrix for $profile', ({
  actor,
  canRead,
  canManageAll,
  canManageOwnTransaction,
}) => {
  const { can } = defineAbilityFor(actor, organization)

  expect(can('read', 'Recurrence')).toBe(canRead)
  expect(can('read', 'Category')).toBe(canRead)
  expect(can('read', 'Transaction')).toBe(canRead)
  expect(can('create', 'Transaction')).toBe(canManageOwnTransaction)
  expect(can('create', 'Recurrence')).toBe(canManageAll)

  for (const action of ['create', 'update', 'delete'] as const) {
    expect(can(action, 'Category')).toBe(canManageAll)
  }

  for (const ownerId of [actor.id, thirdPartyId, null]) {
    const recurrence = recurrenceSchema.parse({ id: recordId, ownerId })
    const transaction = transactionSchema.parse({ id: recordId, ownerId })
    const canManageTransaction =
      canManageAll || (canManageOwnTransaction && ownerId === actor.id)

    for (const action of ['update', 'delete'] as const) {
      expect(can(action, recurrence)).toBe(canManageAll)
      expect(can(action, transaction)).toBe(canManageTransaction)
    }
  }
})
