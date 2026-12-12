import type { ReactNode } from 'react'

interface RecurrenceLayoutProps {
  children: ReactNode
  dialog: ReactNode
}

export default function RecurrenceLayout({
  children,
  dialog,
}: RecurrenceLayoutProps) {
  return (
    <>
      {children}
      {dialog}
    </>
  )
}
