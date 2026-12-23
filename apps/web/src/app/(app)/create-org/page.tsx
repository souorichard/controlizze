import type { Metadata } from 'next'
import {
  Container,
  ContainerContent,
  ContainerContentDescription,
  ContainerContentHeader,
  ContainerContentHeading,
  ContainerContentTitle,
  ContainerHeader,
  ContainerMain,
} from '@/components/container'
import { Header } from '@/components/header'
import { OrgForm } from '@/features/orgs/components/org-form'

export const metadata: Metadata = {
  title: 'Create organization',
}

export default function CreateOrgPage() {
  return (
    <Container className="flex flex-col">
      <ContainerHeader className="pb-5">
        <Header isHome />
      </ContainerHeader>

      <ContainerMain className="flex flex-1 justify-center">
        <ContainerContent reduced>
          <ContainerContentHeader>
            <ContainerContentHeading>
              <ContainerContentTitle>Create organization</ContainerContentTitle>
              <ContainerContentDescription>
                Let's get your organization set up. It only takes a minute
              </ContainerContentDescription>
            </ContainerContentHeading>
          </ContainerContentHeader>

          <OrgForm />
        </ContainerContent>
      </ContainerMain>
    </Container>
  )
}
