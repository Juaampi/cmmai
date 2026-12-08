# CM · Nutrición y Alimentos

Sitio Next.js con catálogo Neon y checkout Mercado Pago, preparado para desplegarse en Netlify.

## Variables que necesita Netlify

En **Site configuration → Environment variables** agregá:

- `DATABASE_URL`: URL pooled de la base Neon de CM.
- `DIRECT_URL`: URL directa de esa misma base, usada por Prisma para actualizar el esquema.
- `MERCADOPAGO_ACCESS_TOKEN`: token privado de la cuenta de Mercado Pago.
- `NEXT_PUBLIC_SITE_URL`: URL principal del sitio, por ejemplo el subdominio `*.netlify.app` o el dominio propio.
- `ADMIN_PASSWORD`: contraseña privada para entrar a `/admin`.
- `SESSION_SECRET`: secreto aleatorio largo para firmar las sesiones privadas de administración y alumnos.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM`: datos del correo saliente para mandar credenciales a los alumnos.
- `ADMIN_NOTIFICATION_EMAIL`: destinatario de avisos por compras aprobadas y exámenes aprobados. Si no se define, se usa `maicalvo@hotmail.es`.

En los alcances de Netlify habilitá `Builds` y `Functions` para `DATABASE_URL`, `Builds` para `DIRECT_URL`, y `Functions` para `MERCADOPAGO_ACCESS_TOKEN`, `ADMIN_PASSWORD`, `SESSION_SECRET` y todas las variables `SMTP_*` / `MAIL_FROM`. Habilitá `Builds` y `Functions` para `NEXT_PUBLIC_SITE_URL`. Conviene definir `NEXT_PUBLIC_SITE_URL` con la URL final del sitio; si la dejás vacía, el código usa el origen de la solicitud.

No pongas `MERCADOPAGO_ACCESS_TOKEN` bajo el prefijo `NEXT_PUBLIC_`. No reutilices la URL de Neon de Patagónicos si querés mantener los datos separados.

El `.env.example` documenta esas variables para desarrollo local. Copialo como `.env.local` y completalo con las URLs y credenciales reales; `.env.local` está excluido de Git. Usá una contraseña larga para `ADMIN_PASSWORD` y un secreto aleatorio para `SESSION_SECRET`.

## Deploy

`netlify.toml` configura el plugin oficial de Next para Netlify. El comando de build sincroniza el esquema de Prisma en Neon, inserta el curso de Manipulación de Alimentos si todavía no existe y compila el sitio. El seed no sobrescribe precios que ya hayan sido cambiados en la base.

Una vez cargadas las variables en Netlify, vinculá el repositorio desde Netlify y ejecutá el deploy. La aplicación debe compilar con Node.js 20.9 o superior.

## Cursos de prueba

El catálogo publica únicamente el Carnet de Manipulación de Alimentos. El precio inicial del seed es $29.900 ARS; una vez creado, se puede editar mediante Prisma Studio o la consola de Neon y el seed no lo sobrescribe. El catálogo guarda nombre, slug, descripción corta, precio, moneda, estado de publicación, destacado, orden y una ruta local para el contenido. Si existe el antiguo curso de prueba `inocuidad-bpm`, el seed lo oculta del catálogo.

## Estado del campus

El botón de compra pide email antes de abrir Mercado Pago y crea una inscripción pendiente. Mercado Pago notifica el resultado al webhook; el sitio genera la clave `cma` más fecha y hora de Buenos Aires, la envía por email y lleva al comprador al campus con sesión iniciada. El alumno puede completar sus datos y documentos desde el campus. Para que el correo se envíe, configurá las variables SMTP con las credenciales de una casilla saliente. El panel privado `/admin` muestra pagos, alumnos y permite actualizar el seguimiento. Configurá una URL pública HTTPS en `NEXT_PUBLIC_SITE_URL` para que Mercado Pago alcance el webhook.

El campus permite el ingreso de alumnos con una compra aprobada. Después del primer acceso, deben completar sus datos personales y subir DNI y foto para ingresar al curso; pueden revisar o corregir los datos antes de rendir. Los archivos DNI y foto se guardan en Neon y solo se descargan desde el panel privado. Los avances, foro y emisión del certificado/carnet todavía requieren gestión administrativa.

## Meta Pixel y Conversiones API

Configurar `NEXT_PUBLIC_META_PIXEL_ID` con el ID del Pixel y `META_CAPI_ACCESS_TOKEN` con el token privado de Conversiones API en Netlify. El evento `Purchase` se envía cuando Mercado Pago confirma el pago; el Pixel registra las vistas de páginas excepto `/pago`, cuya URL de retorno puede incluir el token de activación de un solo uso. `META_TEST_EVENT_CODE` es opcional y se usa solo mientras se verifican eventos en Events Manager.
