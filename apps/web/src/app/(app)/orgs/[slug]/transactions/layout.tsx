import type { ReactNode } from 'react'

interface TransactionLayoutProps {
  children: ReactNode
  dialog: ReactNode
}

export default function TransactionLayout({
  children,
  dialog,
}: TransactionLayoutProps) {
  return (
    <>
      {children}
      {dialog}
    </>
  )
}
