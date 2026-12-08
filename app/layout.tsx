import type { Metadata } from 'next'
import { Suspense } from 'react'
import Script from 'next/script'
import { MetaPixel } from '@/components/meta-pixel'
import './globals.css'

const googleTagManagerContainers = ['GTM-5S6GWT7X', 'GTM-MTGQDCXS']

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
  return <html lang="es-AR"><body>
    {googleTagManagerContainers.map(containerId => <noscript key={'noscript-' + containerId}><iframe src={`https://www.googletagmanager.com/ns.html?id=${containerId}`} height="0" width="0" style={{display:'none',visibility:'hidden'}} title={`Google Tag Manager ${containerId}`}/></noscript>)}
    {googleTagManagerContainers.map(containerId => <Script key={containerId} id={'google-tag-manager-' + containerId} strategy="beforeInteractive" dangerouslySetInnerHTML={{__html:`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${containerId}');`}}/>)}
    <Suspense fallback={null}><MetaPixel/></Suspense>{children}
  </body></html>
}
