import type { PropsWithChildren } from 'react'
import {
  Container,
  ContainerHeader,
  ContainerMain,
} from '@/components/container'
import { Header } from '@/components/header'
import { Tabs } from '@/components/tabs'

export default async function OrganizationLayout({
  children,
  params,
}: PropsWithChildren<{ params: Promise<{ slug: string }> }>) {
  const { slug } = await params
  return (
    <Container>
      <ContainerHeader className="space-y-4">
        <Header slug={slug} />
        <Tabs slug={slug} />
      </ContainerHeader>

      <ContainerMain>{children}</ContainerMain>
    </Container>
  )
}
