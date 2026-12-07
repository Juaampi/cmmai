import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  ...(process.env.NEXT_PUBLIC_SITE_URL || process.env.URL ? { metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || process.env.URL!) } : {}),
  title: { default: 'CMA | Carnet de Manipulación de Alimentos', template: '%s | CMA' },
  description: 'Obtené tu Carnet de Manipulación de Alimentos con capacitación online, acompañamiento profesional y validez nacional.',
  keywords: ['carnet de manipulación de alimentos', 'curso manipulador de alimentos online', 'capacitación alimentos Mar del Plata', 'CMA Nutrición y Alimentos'],
  openGraph: { title: 'CMA | Tu carnet de manipulación de alimentos', description: 'Capacitación online con respaldo profesional en Mar del Plata.', locale: 'es_AR', type: 'website', siteName: 'CMA Nutrición y Alimentos' },
  twitter: { card: 'summary_large_image', title: 'CMA | Carnet de Manipulación de Alimentos', description: 'Capacitación online con respaldo profesional.' },
  robots: { index: true, follow: true },
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es-AR"><body>{children}</body></html>
}
