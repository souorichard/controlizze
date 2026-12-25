import type { ReactNode } from 'react'
import { requireFinancialAccess } from '@/utils/auth'

interface TransactionLayoutProps {
  children: ReactNode
  dialog: ReactNode
  params: Promise<{ slug: string }>
}

export default async function TransactionLayout({
  children,
  dialog,
  params,
}: TransactionLayoutProps) {
  await requireFinancialAccess((await params).slug, 'Transaction')
  return (
    <>
      {children}
      {dialog}
    </>
  )
}
