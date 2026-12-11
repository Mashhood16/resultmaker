import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Request a Demo - CendroClass',
  description: 'Book a free walkthrough of CendroClass for your institution.',
}

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children
}