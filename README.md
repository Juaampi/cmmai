# CMA · Nutrición y Alimentos

Sitio Next.js con catálogo Neon y checkout Mercado Pago, preparado para desplegarse en Netlify.

## Variables que necesita Netlify

En **Site configuration → Environment variables** agregá:

- `DATABASE_URL`: URL pooled de la base Neon de CMA.
- `DIRECT_URL`: URL directa de esa misma base, usada por Prisma para actualizar el esquema.
- `MERCADOPAGO_ACCESS_TOKEN`: token privado de la cuenta de Mercado Pago.
- `NEXT_PUBLIC_SITE_URL`: URL principal del sitio, por ejemplo el subdominio `*.netlify.app` o el dominio propio.

En los alcances de Netlify habilitá `Builds` y `Functions` para `DATABASE_URL`, `Builds` para `DIRECT_URL`, `Functions` para `MERCADOPAGO_ACCESS_TOKEN`, y `Builds` y `Functions` para `NEXT_PUBLIC_SITE_URL`. Conviene definir `NEXT_PUBLIC_SITE_URL` con la URL final del sitio; si la dejás vacía, el código usa `URL`, que Netlify establece automáticamente.

No pongas `MERCADOPAGO_ACCESS_TOKEN` bajo el prefijo `NEXT_PUBLIC_`. No reutilices la URL de Neon de Patagónicos si querés mantener los datos separados.

El `.env.example` documenta esas cuatro variables para desarrollo local. Copialo como `.env.local` y completalo con las URLs y credenciales reales; `.env.local` está excluido de Git.

## Deploy

`netlify.toml` configura el plugin oficial de Next para Netlify. El comando de build sincroniza el esquema de Prisma en Neon, inserta el curso de Manipulación de Alimentos si todavía no existe y compila el sitio. El seed no sobrescribe precios que ya hayan sido cambiados en la base.

Una vez cargadas las cuatro variables en Netlify, vinculá el repositorio desde Netlify y ejecutá el deploy. La aplicación debe compilar con Node.js 20.9 o superior.

## Cursos de prueba

El catálogo publica únicamente el Carnet de Manipulación de Alimentos. El precio inicial del seed es $39.900 ARS; una vez creado, se puede editar mediante Prisma Studio o la consola de Neon y el seed no lo sobrescribe. El catálogo guarda nombre, slug, descripción corta, precio, moneda, estado de publicación, destacado, orden y una ruta local para el contenido. Si existe el antiguo curso de prueba `inocuidad-bpm`, el seed lo oculta del catálogo.

## Estado del campus

El acceso demo es usuario `test`, contraseña `test`; simula una compra y no crea una cuenta real. El campus aún no persiste usuarios, documentos o calificaciones, ni envía alertas del foro o habilita carnets automáticamente. El formulario está marcado como demostración y no envía datos personales.
