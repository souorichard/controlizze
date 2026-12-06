import { api } from '../api-client'

export const metricsApi = api.extend({
  cache: 'no-store',
  headers: { Accept: 'application/json' },
  retry: 0,
  throwHttpErrors: false,
})
