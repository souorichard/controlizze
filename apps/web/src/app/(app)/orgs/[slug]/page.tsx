import { redirect } from 'next/navigation'
import {
  ContainerContent,
  ContainerContentDescription,
  ContainerContentHeader,
  ContainerContentHeading,
  ContainerContentTitle,
} from '@/components/container'
import { getOrganizationAccess } from '@/utils/auth'

export default async function OrganizationPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const { organization, permissions } = await getOrganizationAccess(slug)
  if (permissions.can('read', 'Transaction')) redirect(`/orgs/${slug}/overview`)

  return (
    <ContainerContent>
      <ContainerContentHeader>
        <ContainerContentHeading>
          <ContainerContentTitle>{organization.name}</ContainerContentTitle>
          <ContainerContentDescription>
            Billing access
          </ContainerContentDescription>
        </ContainerContentHeading>
      </ContainerContentHeader>
    </ContainerContent>
  )
}
