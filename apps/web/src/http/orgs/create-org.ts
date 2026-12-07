import { api } from '../api-client'

interface CreateOrgRequest {
  name: string
  description?: string
  // avatarUrl: string | null
}

interface CreateOrgResponse {
  orgId: string
  orgSlug: string
}

export async function createOrg({
  name,
  description,
  // avatarUrl,
}: CreateOrgRequest): Promise<CreateOrgResponse> {
  return api
    .post('/orgs', {
      json: {
        name,
        description,
        // avatarUrl,
      },
    })
    .json<CreateOrgResponse>()
}
