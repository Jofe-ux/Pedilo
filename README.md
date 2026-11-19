# Pedilo

Tu tienda en un link: catálogo, pedidos ordenados por WhatsApp, QR de cobro y libro de ventas con cierre del día. Pensado para vendedores de Bolivia.

**Stack:** Next.js 16 (App Router, Cache Components) · React 19 · Tailwind CSS 4 · Supabase (Postgres, Auth, Storage, Realtime).

## Qué incluye

- **Tienda pública** en `/{tienda}`: menú con categorías y buscador, stock, ofertas, carrito en ventana, recojo o envío, cupones y botón de WhatsApp propio.
- **Panel del vendedor** (`/panel`): pedidos de hoy, cierre del día, productos, promos, clientes frecuentes, estadísticas, horario, plan, perfil y sugerencias.
- **Panel de administrador** (`/admin`): clientes, pagos por QR, estadísticas de la plataforma, mensajes de vendedores, registro de acciones y ajustes (límites y precio de los planes).
- **Avisos de pedidos** en vivo y notificaciones push al celular.
- **Términos y privacidad** públicos (`/terminos`, `/privacidad`), editables desde Admin → Legal.
- **Recuperar contraseña** (`/recuperar`) y confirmación de cuenta por correo (Brevo; ver [`DEPLOY.md`](DEPLOY.md)).
- **Ping diario** (`/api/keep-alive`) para que Supabase gratis no se pause; ver [`DEPLOY.md`](DEPLOY.md).

## Puesta en marcha

```bash
npm install
cp .env.example .env.local   # completa tus claves de Supabase
npm run dev
```

1. En Supabase → **SQL Editor**, ejecuta en orden los archivos de [`supabase/migrations`](supabase/migrations): `0001` a `0006`.
2. Hazte administrador (instrucciones al final de `0002_logo_admin.sql`).
3. Abre <http://localhost:3000>.

Para publicar en Vercel con tu propio dominio, sigue [`DEPLOY.md`](DEPLOY.md).

## Variables de entorno

Ver [`.env.example`](.env.example). Las que empiezan con `NEXT_PUBLIC_` son públicas; `SUPABASE_SERVICE_ROLE_KEY` y `VAPID_PRIVATE_KEY` son **secretas** y solo van en el servidor.

## Documentación de diseño

[`PRODUCT.md`](PRODUCT.md) (a quién sirve) y [`DESIGN.md`](DESIGN.md) (colores, tipografías y componentes). El logo vive en `public/logo.svg`.
