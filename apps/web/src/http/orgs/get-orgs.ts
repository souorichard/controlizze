import type { Role } from '@controlizze/rbac'
import { api } from '../api-client'

export interface GetOrgsResponse {
  orgs: {
    id: string
    name: string
    slug: string
    avatarUrl: string | null
    role: Role
    isOwner: boolean
  }[]
}

export async function getOrgs(): Promise<GetOrgsResponse> {
  const response = await api
    .get('/orgs', {
      next: {
        tags: ['orgs'],
      },
    })
    .json<GetOrgsResponse>()

  return response
}
