# Publicar Pedilo con tu propio dominio

Objetivo: que `https://pedilo.app/mi-tienda` (o el dominio que elijas) funcione para todos.

## 1. Sube el código a GitHub
```bash
git add -A
git commit -m "Pedilo"
git remote add origin https://github.com/TU_USUARIO/pedilo.git
git push -u origin main
```
No subas `.env.local` (ya está ignorado por `.gitignore`).

## 2. Crea el proyecto en Vercel
1. Entra a vercel.com → **Add New → Project** → importa el repositorio.
2. En **Environment Variables** agrega las mismas de `.env.example`:
   - `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_SITE_URL` = tu dominio, por ejemplo `https://pedilo.app`
   - (opcional, avisos push) `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
3. **Deploy**.

## 3. Conecta tu dominio
1. Compra el dominio (Namecheap, GoDaddy, Cloudflare, etc.).
2. En Vercel: **Settings → Domains → Add** → escribe `pedilo.app`.
3. Vercel te muestra los registros DNS (un `A` o un `CNAME`). Cópialos en el panel de tu proveedor del dominio.
4. Espera unos minutos: Vercel activa HTTPS solo.

## 4. Avisa a Supabase de tu dominio
En Supabase → **Authentication → URL Configuration**:
- **Site URL**: `https://pedilo.app`
- **Redirect URLs**: agrega `https://pedilo.app/**`

(Sin esto, los correos de confirmación apuntarían a `localhost`.)

## 5. Revisa antes de abrir al público
- [ ] Ejecutaste las migraciones `0001`, `0002` y `0003` en Supabase.
- [ ] Tu usuario está en la tabla `admins` (ver instrucciones en `0002_logo_admin.sql`).
- [ ] Probaste: crear tienda, subir un producto, hacer un pedido y marcarlo como pagado.
- [ ] En **Authentication → Providers → Email**, decide si exigirás confirmar el correo.
- [ ] Cambiaste las contraseñas que usaste durante las pruebas.

## Que Supabase no se pause (plan gratis)

El plan gratis de Supabase **pausa el proyecto tras 7 días sin actividad**. Pedilo trae un "ping" en `/api/keep-alive` que hace una consulta mínima a la base de datos.

**Opción A (ya incluida): cron de Vercel.** El archivo `vercel.json` programa una llamada **diaria**. No tienes que hacer nada: se activa solo en el despliegue de producción (Vercel → Settings → Cron Jobs para verla).

**Opción B (respaldo): cron-job.org** (gratis).
1. Crea una cuenta en cron-job.org → **Create cronjob**.
2. URL: `https://TU-DOMINIO/api/keep-alive`
3. Frecuencia: cada 2 o 3 días.
4. Guarda. Si quieres protegerlo, define `CRON_SECRET` en Vercel y usa la URL `https://TU-DOMINIO/api/keep-alive?key=TU_SECRETO`.

Comprueba que funciona abriendo esa URL en el navegador: debe responder `{"ok":true,...}`.

> Si el proyecto ya se pausó, entra a supabase.com → tu proyecto → **Restore project**. El ping evita que vuelva a pasar, pero el plan gratis no incluye respaldos: cuando tengas clientes de pago, considera el plan Pro de Supabase.

## Términos y privacidad

Se ven en `/terminos` y `/privacidad` y se editan en **Admin → Legal**. Ejecuta la migración `0006_legal.sql` para cargar el texto inicial. Haz que un abogado los revise antes de lanzar.

## Sobre las claves
- `NEXT_PUBLIC_*`: son públicas, van al navegador.
- `SUPABASE_SERVICE_ROLE_KEY` y `VAPID_PRIVATE_KEY`: **secretas**. Solo en Vercel (variables del servidor), jamás en el código ni en GitHub.
