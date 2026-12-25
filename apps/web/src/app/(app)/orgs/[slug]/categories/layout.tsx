import type { ReactNode } from 'react'
import { requireFinancialAccess } from '@/utils/auth'

interface CategoryLayoutProps {
  children: ReactNode
  dialog: ReactNode
  params: Promise<{ slug: string }>
}

export default async function CategoryLayout({
  children,
  dialog,
  params,
}: CategoryLayoutProps) {
  await requireFinancialAccess((await params).slug, 'Category')
  return (
    <>
      {children}
      {dialog}
    </>
  )
}
