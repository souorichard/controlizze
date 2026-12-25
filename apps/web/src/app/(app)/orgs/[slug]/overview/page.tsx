import type { Metadata } from 'next'
import {
  ContainerContent,
  ContainerContentDescription,
  ContainerContentHeader,
  ContainerContentHeading,
  ContainerContentTitle,
} from '@/components/container'
import { OverviewGrid } from '@/features/overview/components/overview-grid'
import { requireFinancialAccess } from '@/utils/auth'

export const metadata: Metadata = {
  title: 'Overview',
}

export default async function OverviewPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  await requireFinancialAccess((await params).slug, 'Transaction')
  return (
    <ContainerContent>
      <ContainerContentHeader>
        <ContainerContentHeading>
          <ContainerContentTitle>Financial insights</ContainerContentTitle>

          <ContainerContentDescription>
            Get a quick overview of your financial health and performance.
          </ContainerContentDescription>
        </ContainerContentHeading>
      </ContainerContentHeader>

      <OverviewGrid />
    </ContainerContent>
  )
}
