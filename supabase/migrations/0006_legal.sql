-- Pedilo 0006: Términos y condiciones y Política de privacidad, editables por el administrador.
-- Ejecutar en Supabase → SQL Editor (es seguro volver a correrlo: no pisa lo que ya editaste).

create table if not exists public.legal_pages (
  slug       text primary key check (slug in ('terminos', 'privacidad')),
  title      text not null,
  content    text not null,
  updated_at timestamptz not null default now()
);
alter table public.legal_pages enable row level security;
drop policy if exists legal_pages_read on public.legal_pages;
create policy legal_pages_read on public.legal_pages for select using (true);

-- El administrador guarda un documento (queda en el registro de acciones).
create or replace function public.admin_save_legal(p_slug text, p_title text, p_content text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if p_slug not in ('terminos', 'privacidad') then raise exception 'Documento inválido'; end if;
  if char_length(btrim(p_title)) not between 3 and 120 then raise exception 'El título debe tener entre 3 y 120 letras'; end if;
  if char_length(btrim(p_content)) not between 20 and 60000 then raise exception 'El texto es demasiado corto o demasiado largo'; end if;

  insert into public.legal_pages (slug, title, content, updated_at)
  values (p_slug, btrim(p_title), p_content, now())
  on conflict (slug) do update set title = excluded.title, content = excluded.content, updated_at = now();

  perform public.log_action('legal_saved', null, btrim(p_title), jsonb_build_object('slug', p_slug));
end;
$$;
revoke all on function public.admin_save_legal(text, text, text) from public;
grant execute on function public.admin_save_legal(text, text, text) to authenticated;

-- Textos iniciales (plantilla). Edítalos desde Admin → Legal.
insert into public.legal_pages (slug, title, content) values
('terminos', 'Términos y condiciones', $t$
## 1. Qué es Pedilo
Pedilo es una plataforma que permite a vendedores crear una tienda en línea con un link, recibir pedidos ordenados por WhatsApp y llevar el registro de sus ventas. Al usar Pedilo aceptas estos términos.

## 2. Tu cuenta
- Debes dar datos verdaderos y mantener tu contraseña en secreto.
- Eres responsable de todo lo que ocurra desde tu cuenta.
- Solo puedes tener una tienda por cuenta.

## 3. Planes y pagos
- El plan **Gratis** tiene límites de productos y de pedidos al mes, que se muestran en tu panel.
- El plan **Pro** quita esos límites por el periodo y el precio indicados en la pantalla **Plan**.
- El pago del plan Pro se hace por QR y se activa cuando verificamos tu comprobante.
- Si tu plan Pro vence, tu tienda vuelve al plan Gratis; no se borra ningún dato.

## 4. Responsabilidad del vendedor
- Los productos, precios, disponibilidad, entregas y cobros son **entre el vendedor y su cliente**. Pedilo no vende los productos ni procesa los pagos de los pedidos.
- El vendedor debe cumplir las leyes que le apliquen (permisos, impuestos, calidad y garantía de lo que vende).
- Está prohibido vender productos ilegales o peligrosos, publicar contenido engañoso u ofensivo, o usar Pedilo para estafar.

## 5. Uso aceptable
No debes intentar acceder a cuentas ajenas, saturar el servicio, copiar el sistema ni usarlo para enviar mensajes no deseados.

## 6. Suspensión
Podemos suspender o eliminar una tienda que incumpla estos términos o ponga en riesgo a otros usuarios. Puedes dejar de usar Pedilo cuando quieras.

## 7. Disponibilidad
Hacemos lo posible para que Pedilo funcione siempre, pero no garantizamos que no habrá interrupciones, errores o pérdida de información. Te recomendamos guardar tus propios respaldos importantes.

## 8. Cambios
Podemos actualizar estos términos. Si el cambio es importante, te avisaremos en la plataforma. Seguir usando Pedilo significa que lo aceptas.

## 9. Ley aplicable y contacto
Estos términos se rigen por las leyes de Bolivia. Para dudas, reclamos o ayuda, escríbenos desde la sección **Sugerencias** de tu panel.
$t$),
('privacidad', 'Política de privacidad', $t$
## 1. Qué datos recopilamos
**De los vendedores:** correo, nombre, número de WhatsApp, datos de la tienda (nombre, logo, productos, QR de cobro, horario) y comprobantes de pago del plan.

**De los clientes de una tienda:** nombre, celular (opcional), dirección de entrega (si pides envío), notas del pedido y los productos que pides.

## 2. Para qué los usamos
- Crear y mantener tu cuenta y tu tienda.
- Enviar el pedido al vendedor y mostrarle sus ventas, clientes y estadísticas.
- Verificar pagos del plan, dar soporte y mejorar el servicio.
- Avisarte de pedidos nuevos si activas las notificaciones.

No vendemos tus datos ni los usamos para publicidad de terceros.

## 3. Con quién los compartimos
- **El vendedor** al que le haces un pedido recibe tu nombre, celular, dirección y pedido.
- **Proveedores técnicos** que hacen funcionar Pedilo: alojamiento (Vercel) y base de datos y almacenamiento (Supabase).
- **WhatsApp (Meta):** al enviar un pedido se abre WhatsApp con el mensaje armado; desde ahí rigen las condiciones de WhatsApp.
- Autoridades, solo si la ley lo exige.

## 4. Cuánto tiempo los guardamos
Mientras tu cuenta o la tienda estén activas. Si eliminas tu cuenta o pides la baja, borramos tus datos, salvo lo que debamos conservar por ley.

## 5. Tus derechos
Puedes pedir ver, corregir o eliminar tus datos. Los vendedores pueden editar sus datos desde **Mi perfil** y **Mi tienda**. Para cualquier otra solicitud, escríbenos desde **Sugerencias** en tu panel. Si eres cliente de una tienda, también puedes pedirle al vendedor que borre tu pedido.

## 6. Cookies y almacenamiento
Usamos solo lo necesario para mantener tu sesión iniciada y que la tienda funcione. No usamos cookies de publicidad.

## 7. Seguridad
Protegemos los datos con conexión cifrada y control de acceso por usuario. Ningún sistema es 100 % infalible, por eso usa una contraseña segura y no la compartas.

## 8. Menores de edad
Pedilo no está dirigido a menores de 18 años sin supervisión de un adulto.

## 9. Cambios
Podemos actualizar esta política; la fecha de "Última actualización" aparece al inicio de la página.
$t$)
on conflict (slug) do nothing;
