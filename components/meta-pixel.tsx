'use client'

import { useCallback, useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import Script from 'next/script'

const pixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID
const shouldTrackPage = (path: string | null) => Boolean(path && path !== '/pago' && !path.startsWith('/campus') && !path.startsWith('/admin') && !path.startsWith('/inscripcion'))

type PixelWindow = Window & { fbq?: (...args: unknown[]) => void }

export function MetaPixel() {
  const pathname = usePathname()
  const currentPath = useRef(pathname)
  const lastTrackedPath = useRef<string | null>(null)

  currentPath.current = pathname

  const trackPageView = useCallback(() => {
    const path = currentPath.current
    if (!shouldTrackPage(path) || lastTrackedPath.current === path) return
    const fbq = (window as PixelWindow).fbq
    if (!fbq) return
    fbq('track', 'PageView')
    lastTrackedPath.current = path
  }, [])

  useEffect(() => {
    if (pixelId) trackPageView()
  }, [pathname, trackPageView])

  if (!pixelId) return null

  const baseCode = `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${pixelId}');`

  return <>
    <Script id="meta-pixel" strategy="afterInteractive" onReady={trackPageView} dangerouslySetInnerHTML={{ __html: baseCode }}/>
    {shouldTrackPage(pathname) ? <noscript><img height="1" width="1" style={{display:'none'}} src={`https://www.facebook.com/tr?id=${pixelId}&ev=PageView&noscript=1`} referrerPolicy="no-referrer" alt=""/></noscript> : null}
  </>
}
