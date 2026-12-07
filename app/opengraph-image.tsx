import { ImageResponse } from 'next/og'

export const alt = 'CMA Nutrición y Alimentos · Carnet de Manipulación de Alimentos'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function OpenGraphImage() {
  return new ImageResponse(<div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '72px', background: 'linear-gradient(135deg,#eef4ea,#d3e4d1)', color: '#214d3e', fontFamily: 'sans-serif' }}><div style={{ fontSize: 28, letterSpacing: 8, fontWeight: 700 }}>CMA · NUTRICIÓN Y ALIMENTOS</div><div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}><div style={{ fontSize: 64, lineHeight: 1.08, fontWeight: 800, maxWidth: 900 }}>Tu carnet de manipulación, online y a tu ritmo.</div><div style={{ fontSize: 28, color: '#536b5d' }}>Capacitación y acompañamiento profesional · Mar del Plata</div></div><div style={{ display: 'flex', fontSize: 22, color: '#bf6945' }}>Lic. Nutrición Maira Calvo · MP 7285</div></div>, size)
}
