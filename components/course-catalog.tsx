'use client'

import { useEffect, useState } from 'react'
import { BuyButton } from '@/components/buy-button'

type Course = {
  id: string
  slug: string
  name: string
  shortDescription: string
  price: number
  currency: string
}

export function CourseCatalog() {
  const [courses, setCourses] = useState<Course[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('/api/courses', { cache: 'no-store' })
      .then(async (response) => {
        const body = await response.json()
        if (!response.ok) throw new Error(body.message || 'No se pudo cargar el catálogo.')
        setCourses(body.courses)
      })
      .catch(() => setError('No pudimos cargar las capacitaciones. Escribinos por WhatsApp.'))
      .finally(() => setLoading(false))
  }, [])

  return <div className="grid3">
    {loading ? <p className="muted">Cargando capacitaciones…</p> : null}
    {error ? <p className="muted" role="status">{error}</p> : null}
    {!loading && !error ? courses.map((course, index) => <article className="card" key={course.id}>
      <div className="icon">{String(index + 1).padStart(2, '0')}</div>
      <h3>{course.name}</h3>
      <p>{course.shortDescription}</p>
      <p style={{fontFamily:'Manrope',fontSize:26,fontWeight:800,color:'#214d3e',margin:'18px 0 0'}}>{new Intl.NumberFormat('es-AR', { style: 'currency', currency: course.currency, maximumFractionDigits: 0 }).format(course.price)}</p>
      <ul className="muted"><li>Modalidad asincrónica</li><li>Evaluación online</li><li>Campus personal</li></ul>
      <BuyButton courseId={course.slug}/>
    </article>) : null}
    <article className="card"><div className="icon">↗</div><h3>¿Capacitás a un equipo?</h3><p>Coordinemos una propuesta de capacitación para tu comercio o empresa. Factura C disponible.</p><a className="btn light" style={{marginTop:18}} href="https://wa.me/5492235979659?text=Hola%2C%20quisiera%20solicitar%20un%20presupuesto%20para%20capacitar%20a%20mi%20equipo">Solicitar presupuesto</a></article>
  </div>
}
