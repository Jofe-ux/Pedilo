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

## Sobre las claves
- `NEXT_PUBLIC_*`: son públicas, van al navegador.
- `SUPABASE_SERVICE_ROLE_KEY` y `VAPID_PRIVATE_KEY`: **secretas**. Solo en Vercel (variables del servidor), jamás en el código ni en GitHub.
