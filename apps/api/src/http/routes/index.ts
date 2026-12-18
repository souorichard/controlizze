import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import {
  authenticateWithGithubRoute,
  authenticateWithGoogleRoute,
  authenticateWithPasswordRoute,
  createAccountRoute,
  requestPasswordRecoverRoute,
  resetPasswordRoute,
  verifyEmailRoute,
} from './auth/index.ts'
import { oauthAttemptsRoute } from './auth/oauth-attempts.ts'
import { resendVerificationRoute } from './auth/resend-verification.ts'
import {
  createCategoryRoute,
  deleteCategoryRoute,
  getCategoriesRoute,
  getCategoryRoute,
  updateCategoryRoute,
} from './categories/index.ts'
import {
  acceptInviteRoute,
  createInviteRoute,
  getInviteRoute,
  getInvitesRoute,
  getPendingInvitesRoute,
  rejectInviteRoute,
  revokeInviteRoute,
} from './invites/index.ts'
import {
  getMembersRoute,
  removeMemberRoute,
  updateMemberRoleRoute,
} from './members/index.ts'
import {
  getMonthlyBalanceMetricsRoute,
  getPendingTransactionsMetricsRoute,
  getRecentTransactionsMetricsRoute,
  getTopExpenseCategoriesMetricsRoute,
  getTransactionsAmountMetricsRoute,
  getTransactionsBalanceAmountMetricsRoute,
  getTransactionsPerMonthMetricsRoute,
} from './metrics/index.ts'
import {
  createOrgRoute,
  getOrgMembershipRoute,
  getOrgRoute,
  getOrgsRoute,
  leaveOrgRoute,
  shutdownOrgRoute,
  transferOrgRoute,
  updateOrgAvatarRoute,
  updateOrgNameRoute,
} from './orgs/index.ts'
import { getRecurrenceRoute } from './recurrences/get-recurrence.ts'
import {
  createRecurrenceRoute,
  deleteRecurrenceRoute,
  getRecurrencesRoute,
  updateRecurrenceRoute,
  updateRecurrenceStatusRoute,
} from './recurrences/index.ts'
import { healthCheckRoute } from './server/index.ts'
import { getTransactionRoute } from './transactions/get-transaction.ts'
import {
  createTransactionRoute,
  deleteTransactionRoute,
  getTransactionsRoute,
  updateTransactionRoute,
  updateTransactionStatusRoute,
} from './transactions/index.ts'
import {
  deleteAccountRoute,
  getAccountRoute,
  updateAccountAvatarRoute,
  updateAccountNameRoute,
} from './users/index.ts'

type Route = {
  plugin: FastifyPluginAsyncZod
  prefix?: string
}

export const routes: Route[] = [
  {
    plugin: healthCheckRoute,
    prefix: '/health',
  },

  // Users
  {
    plugin: getAccountRoute,
    prefix: '/me',
  },
  {
    plugin: updateAccountNameRoute,
    prefix: '/me/name',
  },
  {
    plugin: updateAccountAvatarRoute,
    prefix: '/me/avatar',
  },
  {
    plugin: deleteAccountRoute,
    prefix: '/me',
  },

  // Authentication
  {
    plugin: createAccountRoute,
    prefix: '/accounts',
  },
  {
    plugin: authenticateWithPasswordRoute,
    prefix: '/sessions',
  },
  {
    plugin: oauthAttemptsRoute,
    prefix: '/sessions/oauth/attempts',
  },
  {
    plugin: authenticateWithGoogleRoute,
    prefix: '/sessions/google',
  },
  {
    plugin: authenticateWithGithubRoute,
    prefix: '/sessions/github',
  },
  {
    plugin: requestPasswordRecoverRoute,
    prefix: '/sessions/forgot-password',
  },
  {
    plugin: resetPasswordRoute,
    prefix: '/sessions/forgot-password/reset',
  },
  {
    plugin: verifyEmailRoute,
    prefix: '/sessions/verify-email',
  },
  {
    plugin: resendVerificationRoute,
    prefix: '/sessions/resend-verification',
  },

  // Organizations
  {
    plugin: createOrgRoute,
    prefix: '/orgs',
  },
  {
    plugin: getOrgsRoute,
    prefix: '/orgs',
  },
  {
    plugin: getOrgRoute,
    prefix: '/orgs/:slug',
  },
  {
    plugin: updateOrgNameRoute,
    prefix: '/orgs/:slug/name',
  },
  {
    plugin: updateOrgAvatarRoute,
    prefix: '/orgs/:slug/avatar',
  },
  {
    plugin: shutdownOrgRoute,
    prefix: '/orgs/:slug',
  },
  {
    plugin: transferOrgRoute,
    prefix: '/orgs/:slug/owner',
  },
  {
    plugin: leaveOrgRoute,
    prefix: '/orgs/:slug/leave',
  },
  {
    plugin: getOrgMembershipRoute,
    prefix: '/orgs/:slug/membership',
  },

  // Members
  {
    plugin: getMembersRoute,
    prefix: '/orgs/:slug/members',
  },
  {
    plugin: updateMemberRoleRoute,
    prefix: '/orgs/:slug/members/:memberId',
  },
  {
    plugin: removeMemberRoute,
    prefix: '/orgs/:slug/members/:memberId',
  },

  // Invites
  {
    plugin: createInviteRoute,
    prefix: '/orgs/:slug/invites',
  },
  {
    plugin: getInviteRoute,
    prefix: '/invites',
  },
  {
    plugin: getInvitesRoute,
    prefix: '/orgs/:slug/invites',
  },
  {
    plugin: revokeInviteRoute,
    prefix: '/orgs/:slug/invites/:inviteId',
  },
  {
    plugin: getPendingInvitesRoute,
    prefix: '/pending-invites',
  },
  {
    plugin: acceptInviteRoute,
    prefix: '/invites/accept',
  },
  {
    plugin: rejectInviteRoute,
    prefix: '/invites/reject',
  },

  // Categories
  {
    plugin: createCategoryRoute,
    prefix: '/orgs/:slug/categories',
  },
  {
    plugin: getCategoriesRoute,
    prefix: '/orgs/:slug/categories',
  },
  {
    plugin: getCategoryRoute,
    prefix: '/orgs/:slug/categories/:categoryId',
  },
  {
    plugin: updateCategoryRoute,
    prefix: '/orgs/:slug/categories/:categoryId',
  },
  {
    plugin: deleteCategoryRoute,
    prefix: '/orgs/:slug/categories/:categoryId',
  },

  // Transactions
  {
    plugin: createTransactionRoute,
    prefix: '/orgs/:slug/transactions',
  },
  {
    plugin: getTransactionsRoute,
    prefix: '/orgs/:slug/transactions',
  },
  {
    plugin: getTransactionRoute,
    prefix: '/orgs/:slug/transactions/:transactionId',
  },
  {
    plugin: updateTransactionRoute,
    prefix: '/orgs/:slug/transactions/:transactionId',
  },
  {
    plugin: updateTransactionStatusRoute,
    prefix: '/orgs/:slug/transactions/:transactionId/status',
  },
  {
    plugin: deleteTransactionRoute,
    prefix: '/orgs/:slug/transactions/:transactionId',
  },

  // Recurrences
  {
    plugin: createRecurrenceRoute,
    prefix: '/orgs/:slug/recurrences',
  },
  {
    plugin: getRecurrencesRoute,
    prefix: '/orgs/:slug/recurrences',
  },
  {
    plugin: getRecurrenceRoute,
    prefix: '/orgs/:slug/recurrences/:recurrenceId',
  },
  {
    plugin: updateRecurrenceRoute,
    prefix: '/orgs/:slug/recurrences/:recurrenceId',
  },
  {
    plugin: updateRecurrenceStatusRoute,
    prefix: '/orgs/:slug/recurrences/:recurrenceId/status',
  },
  {
    plugin: deleteRecurrenceRoute,
    prefix: '/orgs/:slug/recurrences/:recurrenceId',
  },

  // Metrics
  {
    plugin: getTransactionsAmountMetricsRoute,
    prefix: '/orgs/:slug/metrics/transactions-amount',
  },
  {
    plugin: getPendingTransactionsMetricsRoute,
    prefix: '/orgs/:slug/metrics/pending-transactions',
  },
  {
    plugin: getTransactionsBalanceAmountMetricsRoute,
    prefix: '/orgs/:slug/metrics/transactions-balance',
  },
  {
    plugin: getTransactionsPerMonthMetricsRoute,
    prefix: '/orgs/:slug/metrics/transactions-per-month',
  },
  {
    plugin: getTopExpenseCategoriesMetricsRoute,
    prefix: '/orgs/:slug/metrics/top-expense-categories',
  },
  {
    plugin: getMonthlyBalanceMetricsRoute,
    prefix: '/orgs/:slug/metrics/monthly-balance',
  },
  {
    plugin: getRecentTransactionsMetricsRoute,
    prefix: '/orgs/:slug/metrics/recent-transactions',
  },
]
