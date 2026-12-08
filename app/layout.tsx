import type { Metadata } from 'next'
import { Suspense } from 'react'
import { MetaPixel } from '@/components/meta-pixel'
import './globals.css'

export const metadata: Metadata = {
  ...(process.env.NEXT_PUBLIC_SITE_URL || process.env.URL ? { metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || process.env.URL!) } : {}),
  title: { default: 'CM | Carnet de Manipulación de Alimentos', template: '%s | CM' },
  description: 'Obtené tu Carnet de Manipulación de Alimentos con capacitación online, acompañamiento profesional y validez nacional.',
  keywords: ['carnet de manipulación de alimentos', 'curso manipulador de alimentos online', 'capacitación alimentos Mar del Plata', 'CM Nutrición y Alimentos'],
  openGraph: { title: 'CM | Tu carnet de manipulación de alimentos', description: 'Capacitación 100% online con acompañamiento profesional y validez nacional.', locale: 'es_AR', type: 'website', siteName: 'CM Nutrición y Alimentos', images: [{ url: '/maira-calvo.png', alt: 'Lic. en Nutrición Maira Calvo, MP 7285' }] },
  twitter: { card: 'summary_large_image', title: 'CM | Carnet de Manipulación de Alimentos', description: 'Capacitación 100% online con acompañamiento profesional y validez nacional.', images: ['/maira-calvo.png'] },
  robots: { index: true, follow: true },
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es-AR"><body><Suspense fallback={null}><MetaPixel/></Suspense>{children}</body></html>
}
