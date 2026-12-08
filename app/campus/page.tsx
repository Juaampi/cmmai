'use client'

import { useEffect, useState, type FormEvent } from 'react'
import Link from 'next/link'

const manualUrl = 'https://www.argentina.gob.ar/sites/default/files/anmat_manual_manipuladores_de_alimentos_version_2024.pdf'
const modules = [
  { title: 'Introducción', description: 'Conocé el objetivo de la capacitación y cómo recorrer los contenidos.', video: 'https://docs.google.com/videos/d/1gXdtR8fENcQJY6DuLouITt4LUPgs7VzWbzR_F9w7fKc/edit?scene=id.p#scene=id.p', pdf: 'https://drive.google.com/uc?export=download&id=1pqV0leqEVjiBCzVFn7qsr0hledHJhcT5' },
  { title: 'Generalidades', description: 'Conceptos básicos para comprender la manipulación segura de alimentos.', video: 'https://docs.google.com/videos/d/1etSuezbTsL3l1JjKy62HZBR-XnslaFs_P5hOf-gxBFI/edit?usp=drive_link', pdf: 'https://drive.google.com/uc?export=download&id=1ipZ9fjtbmTdCYRIKGvcNMy1eiglpMz47' },
  { title: 'Alimentos seguros', description: 'Prácticas para cuidar los alimentos durante su preparación, conservación y servicio.', video: 'https://docs.google.com/videos/d/1bcryGy-8WfIijfs7XKifQw3Prtrpaxa0B8NkiT7Zdg0/edit?usp=drive_link', pdf: 'https://drive.google.com/uc?export=download&id=1XTGclcQahTf9lZH5ZLcNn9Cku2b0lNH-' },
  { title: 'Cinco claves de la inocuidad alimentaria', description: 'Repasá las claves recomendadas para mantener alimentos inocuos.', video: 'https://docs.google.com/videos/d/1OVKAwtl9z4qtDIoEuChAM6ck91C9hI0dPLZhmfB5NMU/edit?usp=drive_link', pdf: 'https://drive.google.com/uc?export=download&id=15ysYfid3iDzShT2HKBvQ8ociE4Hoz3at' },
  { title: 'Enfermedades transmitidas por alimentos', description: 'Identificá riesgos y conocé cómo prevenir enfermedades transmitidas por alimentos.' },
  { title: 'Alimentos libres de gluten', description: 'Pautas de manipulación para prevenir la contaminación cruzada con gluten.' },
  { title: 'Nutrición', description: 'Una introducción a la relación entre alimentación, nutrientes y salud.' },
]
const questions = [
  'Los alimentos deben cumplir con la legislación alimentaria vigente para poder ser comercializados.',
  'El concepto de alimento seguro contempla sólo la ausencia de contaminantes.',
  'La seguridad alimentaria contempla únicamente que los alimentos sean inocuos, sin considerar su disponibilidad y acceso.',
  'Los peligros alimentarios pueden ser físicos, químicos o biológicos y representar un riesgo para la salud de quienes lo consumen.',
  'Si se observa crecimiento de hongos en la superficie de un alimento, es suficiente con retirar la parte afectada para consumir el resto.',
  'Un alimento que ha sufrido deterioro en sus características organolépticas debido a causas físicas, químicas o biológicas se considera un alimento alterado.',
  'El rol del manipulador de alimentos se limita exclusivamente a las personas que cocinan.',
  'El uso de guantes reemplaza la necesidad de realizar un correcto lavado de manos durante la manipulación de alimentos.',
  'Los productos de limpieza y desinfección pueden almacenarse junto con los alimentos siempre que estén correctamente cerrados.',
  'Para lograr una correcta desinfección es importante respetar la concentración y el tiempo de contacto indicado por el fabricante.',
  'La presencia de insectos y roedores en los establecimientos alimentarios puede representar un riesgo de contaminación de los alimentos.',
  'La contaminación cruzada indirecta puede producirse cuando se utilizan utensilios o superficies contaminadas con alimentos crudos y luego se ponen en contacto con alimentos listos para consumir.',
  'Dejar los alimentos cocidos a temperatura ambiente durante más de dos horas antes de refrigerarlos es una práctica segura de enfriamiento.',
  'Las temperaturas comprendidas entre 5 °C y 60 °C se conocen como zona de peligro, ya que favorecen el crecimiento de muchos microorganismos.',
  'Los factores que desfavorecen el crecimiento de microorganismos en los alimentos son: nutrientes, disponibilidad de agua, temperatura, oxígeno y tiempo. En tanto que, los factores que favorecen son: sal, azúcar y acidez.',
  'Las enfermedades transmitidas por alimentos pueden afectar a cualquier persona, pero los niños, adultos mayores, embarazadas y personas con enfermedades preexistentes presentan mayor riesgo.',
  'La aplicación de las cinco claves para la inocuidad de los alimentos contribuye a prevenir enfermedades transmitidas por alimentos.',
  'Un alimento envasado que presenta su envase hinchado, dañado o alterado puede comercializarse si todavía no alcanzó su fecha de vencimiento.',
  'Los alimentos que contienen ingredientes alergénicos deben identificarse correctamente para evitar reacciones adversas en personas sensibles.',
  'Utilizar los mismos utensilios para preparar alimentos con y sin alérgenos no representa un riesgo si se retiran los restos visibles.',
]
type StudentEnrollment = { id: string; courseName: string; trackingStatus: string; carnetUrl: string | null; profileComplete: boolean; examScore: number | null; examPassedAt: string | null }

export default function Campus() {
  const [registered, setRegistered] = useState(false)
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [loginError, setLoginError] = useState('')
  const [score, setScore] = useState<number | null>(null)
  const [examPassed, setExamPassed] = useState(false)
  const [examMessage, setExamMessage] = useState('')
  const [examBusy, setExamBusy] = useState(false)
  const [accountName, setAccountName] = useState('')
  const [isDemo, setIsDemo] = useState(false)
  const [loginBusy, setLoginBusy] = useState(false)
  const [enrollments, setEnrollments] = useState<StudentEnrollment[]>([])
  const [emailNotice, setEmailNotice] = useState('')

  useEffect(() => {
    const emailStatus = new URLSearchParams(window.location.search).get('access_email')
    if (emailStatus === 'sent') setEmailNotice('Te enviamos las credenciales de acceso a tu email.')
    if (emailStatus === 'not_sent') setEmailNotice('Tu sesión ya está iniciada, pero no pudimos enviar las credenciales por email. Escribinos por WhatsApp para ayudarte.')
    const refreshSession = () => fetch('/api/campus/session', { cache: 'no-store' }).then(response => response.json()).then(data => {
      if (data.authenticated) {
        const currentEnrollments: StudentEnrollment[] = data.enrollments || []
        const latestAttempt = currentEnrollments.find(enrollment => enrollment.examScore !== null)
        setRegistered(true); setIsDemo(false); setAccountName(data.student.fullName || data.student.email); setEnrollments(currentEnrollments)
        setExamPassed(currentEnrollments.some(enrollment => enrollment.examPassedAt))
        setScore(latestAttempt?.examScore ?? null)
        if (latestAttempt) setExamMessage(latestAttempt.examPassedAt ? 'Tu aprobación quedó guardada.' : `Tu último intento fue de ${latestAttempt.examScore}/20. Podés volver a rendir.`)
      }
    }).catch(() => undefined)
    refreshSession()
    const timer = window.setInterval(refreshSession, 30_000)
    return () => window.clearInterval(timer)
  }, [])

  function register(event: FormEvent<HTMLFormElement>) { event.preventDefault(); setIsDemo(true); setRegistered(true) }
  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    if (data.get('username') === 'test' && data.get('password') === 'test') { setIsDemo(true); setRegistered(true); setLoginError('') }
    else {
      setLoginBusy(true)
      const response = await fetch('/api/campus/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: data.get('username'), password: data.get('password') }) }).catch(() => null)
      const result = await response?.json().catch(() => ({}))
      if (!response?.ok) setLoginError(result?.message || 'No se pudo iniciar sesión.')
      else {
        const currentEnrollments: StudentEnrollment[] = result.enrollments || []
        const latestAttempt = currentEnrollments.find(enrollment => enrollment.examScore !== null)
        setIsDemo(false); setRegistered(true); setAccountName(result.fullName || data.get('username') as string); setEnrollments(currentEnrollments)
        setExamPassed(currentEnrollments.some(enrollment => enrollment.examPassedAt)); setScore(latestAttempt?.examScore ?? null)
        if (latestAttempt) setExamMessage(latestAttempt.examPassedAt ? 'Tu aprobación quedó guardada.' : `Tu último intento fue de ${latestAttempt.examScore}/20. Podés volver a rendir.`)
        setLoginError('')
      }
      setLoginBusy(false)
    }
  }
  async function logout() { await fetch('/api/campus/logout', { method: 'POST' }).catch(() => undefined); setRegistered(false); setIsDemo(false); setAccountName(''); setEnrollments([]); setExamPassed(false); setScore(null); setMode('login') }
  async function grade(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setExamBusy(true)
    setExamMessage('')
    const data = new FormData(event.currentTarget)
    const answers = questions.map((_, index) => data.get(`q${index}`))
    const enrollment = enrollments.find(item => item.profileComplete)
    try {
      const response = await fetch('/api/campus/exam', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ answers, demo: isDemo, enrollmentId: enrollment?.id }) })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) { setExamMessage(result.message || 'No se pudo corregir la evaluación.'); setExamBusy(false); return }
      setScore(result.score)
      setExamPassed(Boolean(result.passed))
      setExamMessage(isDemo ? 'Resultado de muestra: esta cuenta demo no guarda notas ni habilita el carnet.' : result.passed ? '¡Aprobaste! Maira verá el resultado y podrá cargar tu carnet cuando corresponda.' : 'Todavía no llegaste a los 12 puntos. Podés revisar el material y volver a intentarlo.')
      if (!isDemo && enrollment) setEnrollments(current => current.map(item => item.id === enrollment.id ? { ...item, examScore: result.score, examPassedAt: result.passed ? result.examPassedAt || new Date().toISOString() : null, trackingStatus: result.passed ? 'exam_passed' : item.trackingStatus } : item))
    } catch {
      setExamMessage('No hubo conexión. Revisá tu conexión e intentá de nuevo.')
    }
    setExamBusy(false)
  }

  return <>
    <div className="topline">{accountName ? `Hola, ${accountName} · El avance del curso todavía no se guarda.` : 'CAMPUS CM · También podés recorrer la demo con usuario test y contraseña test.'}</div>
    <div className="wrap"><header className="nav"><Link className="brand" href="/">CM<small>NUTRICIÓN Y ALIMENTOS</small></Link><Link className="btn light" href="/">Volver al sitio</Link></header></div>
    <main className="wrap section">
      {!registered ? mode === 'login' ? <div className="loginbox" style={{maxWidth:620}}><span className="eyebrow">Acceso al campus</span><h1 style={{fontFamily:'Manrope'}}>Entrá al campus CM</h1><p className="muted">Si ya compraste, ingresá con el email de tu compra y la contraseña que creaste al completar la inscripción.</p><div className="demo-credentials"><b>Cuenta demo:</b> test <span>·</span> <b>Contraseña:</b> test</div><form onSubmit={login} className="demo-login"><label>Email o usuario<input name="username" autoComplete="username" defaultValue="test" required/></label><label>Contraseña<input name="password" type="password" autoComplete="current-password" defaultValue="test" required/></label><button className="btn dark" disabled={loginBusy}>{loginBusy ? 'Ingresando…' : 'Entrar al campus'}</button>{loginError ? <p role="alert" className="login-error">{loginError}</p> : null}</form><button className="textlink register-toggle" onClick={() => setMode('register')}>Ver el formulario de inscripción de prueba</button></div>
        : <div className="loginbox" style={{maxWidth:760}}><span className="eyebrow">Inscripción de demostración</span><h1 style={{fontFamily:'Manrope'}}>Datos de inscripción</h1><p className="muted">Este formulario ilustra el paso posterior al pago. No guarda ni envía información personal ni archivos.</p><form onSubmit={register} className="formgrid"><label>Nombre completo<input required name="name" autoComplete="name"/></label><label>DNI<input required name="dni" inputMode="numeric"/></label><label>CUIT / CUIL<input required name="cuit"/></label><label>Email<input required type="email" name="email" autoComplete="email"/></label><label>Teléfono<input required type="tel" name="phone"/></label><label>Domicilio completo<input required name="address" autoComplete="street-address"/></label><label>Ocupación o puesto<input required name="job"/></label><label>Lugar de trabajo<input required name="workplace"/></label><label>DNI frente y dorso en un PDF<input required type="file" accept="application/pdf" name="dniFile"/></label><label>Foto carnet en JPG<input required type="file" accept="image/jpeg" name="photo"/></label><label className="full">Crear contraseña<input required minLength={8} type="password" name="password" autoComplete="new-password"/></label><div className="full"><button className="btn dark">Ver campus de prueba</button><button type="button" className="textlink register-toggle" onClick={() => setMode('login')}>Volver al inicio de sesión demo</button></div></form></div>
        : <>
          {emailNotice ? <div className="campus-notice" role="status">{emailNotice}</div> : null}
          <div className="campus-welcome"><span className="eyebrow">{accountName ? 'Campus CM · Inscripción vinculada' : 'Campus de demostración · Compra simulada'}</span><h1>Manipulación de Alimentos</h1><p>Avanzá módulo por módulo. Abrí cada sección para ver la clase y descargar el material.</p><div className="welcome-pills"><span>7 módulos + evaluación + carnet</span><span>Material descargable</span><span>Evaluación online</span></div></div>
          {accountName && enrollments.some(enrollment => !enrollment.profileComplete) ? <section className="profile-reminder"><div><b>Completá los datos de inscripción</b><p>Subí tu documentación para que podamos validar tus datos y gestionar el carnet cuando apruebes el examen.</p></div>{enrollments.filter(enrollment => !enrollment.profileComplete).map(enrollment => <Link className="btn light" href={`/inscripcion?inscripcion=${encodeURIComponent(enrollment.id)}`} key={enrollment.id}>Completar inscripción · {enrollment.courseName}</Link>)}</section> : null}
          <div className="campus-layout">
            <aside className="campus-sidebar"><div className="sidebar-card"><span className="eyebrow">Tu capacitación</span><h2>Contenido del curso</h2><p>Elegí un módulo para comenzar. El avance todavía no se guarda.</p><a className="manual-link" href={manualUrl} target="_blank" rel="noreferrer"><span className="manual-icon">PDF</span><span><b>Manual de estudio</b><small>ANMAT · última versión</small></span><span aria-hidden="true">↗</span></a><button className="textlink register-toggle" onClick={logout}>Cerrar sesión</button></div></aside>
            <div className="campus-content">
              <div className="content-heading"><div><span className="eyebrow">Material de aprendizaje</span><h2>Recorré los módulos</h2></div><span className="content-count">9 pasos</span></div>
              <div className="module-accordions">{modules.map((module, index) => <details className="module-accordion" id={`mod-${index}`} key={module.title} open={index === 0}><summary><span className="module-number">{String(index + 1).padStart(2, '0')}</span><span className="module-summary"><b>{module.title}</b><small>{module.description}</small></span><span className="module-toggle" aria-hidden="true">+</span></summary><div className="module-body"><p>{module.description}</p>{module.video && module.pdf ? <div className="resources"><a className="btn dark" href={module.video} target="_blank" rel="noreferrer"><span aria-hidden="true">▶</span> Ver video</a><a className="btn light" href={module.pdf} target="_blank" rel="noreferrer" download><span aria-hidden="true">↓</span> Descargar material</a></div> : <div className="pending-material">El video y el material de este módulo se agregarán próximamente.</div>}</div></details>)}</div>
              <details className="module-accordion assessment-accordion" id="mod-7"><summary><span className="module-number assessment-number">08</span><span className="module-summary"><b>Evaluación final</b><small>20 preguntas de Verdadero o Falso · se aprueba con 12 puntos.</small></span><span className="module-toggle" aria-hidden="true">+</span></summary><div className="module-body"><h3>CM NUTRICIÓN Y ALIMENTOS – Evaluación final de Manipulación Segura de Alimentos</h3><p><b>Total: 20 puntos</b> · 1 punto por respuesta correcta.</p><p><b>Modalidad e instrucciones de evaluación</b><br/>La evaluación se realizará bajo la modalidad de autocorrección y estará compuesta por una serie de preguntas con formato de Verdadero o Falso (V/F).</p><p><b>Instrucciones para responder</b></p><ul className="exam-instructions"><li>Leé atentamente cada afirmación antes de responder.</li><li>Seleccioná V (Verdadero) si considerás que la afirmación es correcta.</li><li>Seleccioná F (Falso) si considerás que la afirmación es incorrecta.</li><li>Marcá una sola opción por pregunta.</li><li>Revisá tus respuestas antes de finalizar y enviar la evaluación.</li></ul><p><b>Criterio de aprobación:</b> para aprobar deberás alcanzar al menos un 60 %: 12 puntos o más sobre 20.</p>{examPassed && !isDemo ? <p role="status" className="score">¡Evaluación aprobada! Resultado guardado: {score ?? enrollments.find(item => item.examPassedAt)?.examScore ?? 12}/20. Maira ya puede cargar tu carnet cuando estén validados tus datos.</p> : !isDemo && !enrollments.some(item => item.profileComplete) ? <p className="pending-material">Completá tus datos y adjuntá la documentación de inscripción para habilitar la evaluación.</p> : <form onSubmit={grade} className="exam-form">{questions.map((question, index) => <fieldset className="question" key={index}><legend>{index + 1}. {question} <small>1 punto</small></legend><label className="option"><input required type="radio" name={`q${index}`} value="V"/>V (Verdadero)</label><label className="option"><input required type="radio" name={`q${index}`} value="F"/>F (Falso)</label></fieldset>)}<button className="btn dark" disabled={examBusy}>{examBusy ? 'Corrigiendo…' : 'Finalizar y corregir evaluación'}</button></form>}{score !== null && !examPassed ? <p role="status" className="score">Resultado: {score}/20. {examMessage}</p> : examMessage && isDemo ? <p role="status" className="score">Resultado: {score}/20. {examMessage}</p> : null}{examMessage && !isDemo && score === null ? <p role="alert" className="exam-error">{examMessage}</p> : null}</div></details>
              <details className="module-accordion carnet-accordion" id="mod-8"><summary><span className="module-number">09</span><span className="module-summary"><b>Descargá tu carnet</b><small>Disponible en tu campus cuando Maira cargue el enlace después de aprobar el examen.</small></span><span className="module-toggle" aria-hidden="true">+</span></summary><div className="module-body">{accountName && enrollments.some(enrollment => enrollment.carnetUrl) ? enrollments.filter(enrollment => enrollment.carnetUrl).map((enrollment, index) => <div className="carnet-download" key={`${enrollment.courseName}-${index}`}><p><b>{enrollment.courseName}</b></p><a className="btn dark" href={enrollment.carnetUrl!} target="_blank" rel="noreferrer">Descargar mi carnet ↗</a></div>) : accountName && enrollments.some(enrollment => enrollment.trackingStatus === 'exam_passed') ? <p className="pending-material">Tu examen figura como aprobado. El carnet aparecerá acá cuando Maira cargue el enlace de descarga.</p> : <p className="pending-material">Una vez aprobado el examen, Maira cargará tu carnet en este apartado y vas a poder descargarlo desde acá.</p>}</div></details>
              <section className="forum-card"><div className="forum-icon">?</div><div><span className="eyebrow">Acompañamiento</span><h2>Foro de consultas</h2><p>El foro y las alertas de consulta todavía no están conectados.</p></div><textarea aria-label="Consulta de muestra" placeholder="Próximamente" rows={3} disabled/><button className="btn light" disabled>Próximamente</button></section>
            </div>
          </div>
          {!accountName ? <p className="demo-disclaimer">Recorrido de ejemplo · Avance no guardado · Ninguna transacción real</p> : <p className="demo-disclaimer">Tu cuenta está activa · El avance del curso aún no se guarda</p>}
        </>}
    </main>
    <style jsx>{`
      .formgrid{display:grid;grid-template-columns:1fr 1fr;gap:14px}.formgrid label,.demo-login label{display:grid;gap:7px;font-size:13px;font-weight:600}.formgrid input,.demo-login input,.forum-card textarea{width:100%;border:1px solid #d8e0d7;border-radius:9px;padding:12px;font:inherit}.full{grid-column:1/-1}.textlink{text-decoration:underline;color:#28523f;background:none;border:0;padding:0;cursor:pointer}.register-toggle{margin-top:17px}.demo-credentials{background:#edf2ea;border-radius:9px;padding:14px 16px;margin:20px 0;color:#214d3e}.demo-credentials span{padding:0 8px;color:#89968e}.demo-login{display:grid;gap:13px}.login-error{color:#a33;margin:0}
      .campus-welcome{padding:24px 0 30px;border-bottom:1px solid #e2e9e1}.campus-welcome h1{font:800 clamp(32px,4vw,46px)/1.1 Manrope,sans-serif;letter-spacing:-.04em;margin:10px 0}.campus-welcome>p{color:#617168;margin:0}.welcome-pills{display:flex;gap:9px;flex-wrap:wrap;margin-top:20px}.welcome-pills span{font-size:12px;font-weight:600;color:#345744;background:#e9f0e8;border-radius:99px;padding:8px 12px}.campus-layout{display:grid;grid-template-columns:280px minmax(0,1fr);gap:26px;padding-top:28px;align-items:start}.sidebar-card{background:#fff;border:1px solid #e5ebe4;border-radius:16px;padding:22px;position:sticky;top:20px}.sidebar-card h2,.content-heading h2,.forum-card h2{font:700 19px Manrope;margin:8px 0}.sidebar-card>p,.forum-card p{font-size:13px;line-height:1.65;color:#68776f;margin:0}.manual-link{display:flex;align-items:center;gap:10px;padding:13px 10px;border:1px solid #e5ebe4;border-radius:11px;margin-top:19px}.manual-icon{display:grid;place-items:center;background:#f7e9e2;color:#b95738;font-size:10px;font-weight:800;width:38px;height:38px;border-radius:9px}.manual-link span:nth-child(2){display:grid;gap:3px;flex:1}.manual-link b{font-size:12px}.manual-link small{font-size:11px;color:#728078}.manual-link>span:last-child{color:#77857c}.content-heading{display:flex;justify-content:space-between;align-items:center;margin-bottom:13px}.content-heading h2{font-size:23px;margin:5px 0}.content-count{font-size:12px;color:#66776d;background:#e9f0e8;padding:7px 11px;border-radius:99px}.module-accordions{display:grid;gap:10px}.module-accordion{background:#fff;border:1px solid #e3e9e2;border-radius:14px;overflow:hidden;scroll-margin-top:20px}.module-accordion[open]{border-color:#cbd9ce;box-shadow:0 8px 25px #1e49320c}.module-accordion summary{display:flex;align-items:center;gap:14px;padding:17px;list-style:none;cursor:pointer}.module-accordion summary::-webkit-details-marker{display:none}.module-number{flex:0 0 42px;width:42px;height:42px;display:grid;place-items:center;border-radius:12px;background:#edf3eb;color:#315940;font:800 14px Manrope}.module-summary{display:grid;gap:5px;flex:1;min-width:0}.module-summary b{font:700 14px Manrope;color:#263b30}.module-summary small{color:#718078;font-size:12px;line-height:1.5}.module-toggle{display:grid;place-items:center;width:29px;height:29px;border-radius:50%;color:#345744;background:#edf3eb;font-size:20px;transition:transform .2s}.module-accordion[open] .module-toggle{transform:rotate(45deg)}.module-body{border-top:1px solid #edf0ec;padding:18px 18px 20px 73px}.module-body>p{font-size:13px;line-height:1.65;color:#65746b;margin:0 0 14px}.resources{display:flex;gap:10px;flex-wrap:wrap}.resources .btn{font-size:12px;padding:11px 15px;gap:7px}.pending-material{font-size:12px;color:#6a766e;background:#f5f7f3;border-radius:9px;padding:12px}.assessment-number{background:#fff0e8;color:#b85c38}.assessment-accordion[open]{border-color:#e6c9bb}.question{border:1px solid #e6ebe4;border-radius:10px;padding:14px;margin:12px 0}.question legend{font-weight:700;font-size:13px}.option{display:flex;gap:8px;padding:7px;color:#596a62;font-size:13px}.score{padding:14px;background:#eaf1e8;border-radius:9px;font-weight:700;font-size:13px}.forum-card{display:grid;grid-template-columns:42px 1fr;gap:0 13px;background:#f0f4ed;border:1px solid #e2e9df;border-radius:15px;padding:20px;margin-top:17px}.forum-icon{width:38px;height:38px;border-radius:11px;background:#fff;display:grid;place-items:center;color:#42634d;font-weight:800;grid-row:span 2}.forum-card h2{margin:4px 0}.forum-card>div:nth-child(2){align-self:center}.forum-card textarea,.forum-card button{grid-column:2;margin-top:12px}.forum-card button{justify-self:start}.demo-disclaimer{text-align:center;color:#87938b;font-size:11px;margin-top:22px}
      @media(max-width:800px){.campus-layout{grid-template-columns:1fr}.sidebar-card{position:static}.formgrid{grid-template-columns:1fr}.full{grid-column:auto}}@media(max-width:520px){.module-accordion summary{gap:10px;padding:13px}.module-number{flex-basis:36px;width:36px;height:36px}.module-summary b{font-size:13px}.module-summary small{font-size:11px}.module-body{padding:15px}.resources .btn{flex:1}.forum-card{grid-template-columns:34px 1fr;padding:15px}.forum-icon{width:32px;height:32px}}
    `}</style>
  </>
}
