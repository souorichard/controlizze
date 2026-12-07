'use server'

import { updateTag } from 'next/cache'
import { createOrg } from '@/http/orgs/create-org'
import { getOrgs } from '@/http/orgs/get-orgs'
import type { ActionResponse } from '@/interfaces/action'
import { actionError } from '@/utils/action-error'
import type { CreateOrgData } from './schemas'

export async function createOrgAction({
  name,
  description,
}: CreateOrgData): Promise<ActionResponse> {
  try {
    await createOrg({ name, description })
  } catch (error) {
    return await actionError(error)
  }

  try {
    updateTag('orgs')
  } catch {
    console.error('Could not invalidate the organizations cache')
  }

  return {
    success: true,
    message: 'Successfully created organization',
  }
}

export async function getOrgsAction() {
  const { orgs } = await getOrgs()

  return orgs
}
