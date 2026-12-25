import type { ReactNode } from 'react'
import { requireFinancialAccess } from '@/utils/auth'

interface RecurrenceLayoutProps {
  children: ReactNode
  dialog: ReactNode
  params: Promise<{ slug: string }>
}

export default async function RecurrenceLayout({
  children,
  dialog,
  params,
}: RecurrenceLayoutProps) {
  await requireFinancialAccess((await params).slug, 'Recurrence')
  return (
    <>
      {children}
      {dialog}
    </>
  )
}
