import Link from 'next/link'
import { getPrisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export default async function PaymentPage({ searchParams }: { searchParams: Promise<{ status?: string; inscripcion?: string; acceso?: string }> }) {
  const { status, inscripcion, acceso } = await searchParams
  const enrollment = inscripcion ? await getPrisma().enrollment.findUnique({ where: { id: inscripcion } }).catch(() => null) : null
  const approved = enrollment?.paymentStatus === 'approved'
  const pending = status === 'pending' || status === 'in_process'
  const failed = status === 'failure' || status === 'rejected'
  const verifying = Boolean(inscripcion) && !approved && !pending && !failed
  const activationUrl = inscripcion && acceso ? `/api/campus/activate?inscripcion=${encodeURIComponent(inscripcion)}&acceso=${encodeURIComponent(acceso)}` : null
  return <main className="wrap" style={{minHeight:'70vh',display:'grid',placeItems:'center',padding:'70px 0'}}>{verifying ? <meta httpEquiv="refresh" content="5"/> : null}{approved && activationUrl ? <meta httpEquiv="refresh" content={`2;url=${activationUrl}`}/> : null}<section className="card" style={{maxWidth:620,textAlign:'center',padding:40}}><span className="eyebrow">CM · Mercado Pago</span><h1 style={{fontFamily:'Manrope'}}>{approved?'¡Pago confirmado!':verifying?'Estamos verificando tu pago':pending?'Tu pago está pendiente':'No se completó el pago'}</h1><p className="muted">{approved?'Estamos preparando tu acceso y enviando las credenciales a tu email. En unos segundos vas a entrar al campus con la sesión iniciada.':verifying?'Esperá unos segundos mientras Mercado Pago nos confirma la operación. Esta pantalla se actualizará automáticamente.':pending?'Mercado Pago todavía está procesando el pago. Cuando se confirme, vas a poder continuar con tu inscripción.':'Podés volver a intentar la compra o escribirnos para que te ayudemos.'}</p>{approved && activationUrl ? <Link className="btn dark" href={activationUrl}>Entrar al campus</Link> : approved ? <Link className="btn dark" href="/campus">Ir al campus</Link> : null}<p><Link href="/">Volver al inicio</Link></p></section></main>
}
