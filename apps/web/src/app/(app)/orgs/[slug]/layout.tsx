import type { PropsWithChildren } from 'react'
import {
  Container,
  ContainerHeader,
  ContainerMain,
} from '@/components/container'
import { Header } from '@/components/header'
import { Tabs } from '@/components/tabs'
import { getOrganizationAccess } from '@/utils/auth'
import { getOrganizationLinks } from '@/utils/organization-navigation'

export default async function OrganizationLayout({
  children,
  params,
}: PropsWithChildren<{ params: Promise<{ slug: string }> }>) {
  const { slug } = await params
  const { permissions, subject } = await getOrganizationAccess(slug)
  const links = getOrganizationLinks(slug, subject, permissions)

  return (
    <Container>
      <ContainerHeader className="space-y-4">
        <Header slug={slug} organizationLinks={links} />
        <Tabs links={links} />
      </ContainerHeader>

      <ContainerMain>{children}</ContainerMain>
    </Container>
  )
}
