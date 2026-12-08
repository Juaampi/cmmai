import { createHash } from 'node:crypto'
import type { Enrollment } from '@prisma/client'

const sha256 = (value: string) => createHash('sha256').update(value.trim().toLowerCase()).digest('hex')

export async function sendMetaPurchaseEvent(enrollment: Enrollment) {
  const pixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID
  const accessToken = process.env.META_CAPI_ACCESS_TOKEN
  if (!pixelId || !accessToken) return

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || process.env.URL || '').replace(/\/+$/, '')
  if (!siteUrl) throw new Error('NEXT_PUBLIC_SITE_URL or URL is required for Meta web events')

  const version = process.env.META_GRAPH_API_VERSION || 'v25.0'
  const event = {
    event_name: 'Purchase',
    event_time: Math.floor((enrollment.paidAt || new Date()).getTime() / 1000),
    event_id: `purchase_${enrollment.id}`,
    action_source: 'website',
    event_source_url: `${siteUrl}/pago`,
    user_data: {
      em: [sha256(enrollment.email)],
      external_id: [sha256(enrollment.id)],
      ...(enrollment.metaClientIpAddress ? { client_ip_address: enrollment.metaClientIpAddress } : {}),
      ...(enrollment.metaClientUserAgent ? { client_user_agent: enrollment.metaClientUserAgent } : {}),
      ...(enrollment.metaFbp ? { fbp: enrollment.metaFbp } : {}),
      ...(enrollment.metaFbc ? { fbc: enrollment.metaFbc } : {}),
    },
    custom_data: {
      currency: enrollment.currency,
      value: enrollment.amount,
      order_id: enrollment.id,
      content_ids: [enrollment.courseId],
      content_name: enrollment.courseName,
      content_type: 'product',
    },
  }

  const payload = {
    data: [event],
    ...(process.env.META_TEST_EVENT_CODE ? { test_event_code: process.env.META_TEST_EVENT_CODE } : {}),
  }
  const response = await fetch(`https://graph.facebook.com/${version}/${pixelId}/events?access_token=${encodeURIComponent(accessToken)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    cache: 'no-store',
  })
  if (!response.ok) {
    const result = await response.json().catch(() => ({}))
    console.error('[cm meta] Conversions API rejected Purchase event', response.status, result?.error?.code || '')
    throw new Error('Meta Conversions API rejected Purchase event')
  }
}
