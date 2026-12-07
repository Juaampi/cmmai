import Link from 'next/link'

export default async function PaymentPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams
  const approved = status === 'success'
  const pending = status === 'pending'
  return <main className="wrap" style={{minHeight:'70vh',display:'grid',placeItems:'center',padding:'70px 0'}}><section className="card" style={{maxWidth:620,textAlign:'center',padding:40}}><span className="eyebrow">CMA · Mercado Pago</span><h1 style={{fontFamily:'Manrope'}}>{approved?'¡Gracias por tu compra!':pending?'Tu pago está pendiente':'No se completó el pago'}</h1><p className="muted">{approved?'Recibimos el regreso de Mercado Pago. El acceso al campus se habilitará cuando CMA confirme el pago y los datos de inscripción.':pending?'Mercado Pago todavía está procesando el pago. Cuando se confirme, vas a poder continuar con tu inscripción.':'Podés volver a intentar la compra o escribirnos para que te ayudemos.'}</p><Link className="btn dark" href="/">Volver al inicio</Link></section></main>
}
