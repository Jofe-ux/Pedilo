-- Pedilo: logo de tienda, tiendas suspendidas y rol administrador.
-- Ejecutar en Supabase → SQL Editor (es seguro volver a correrlo).

-- ───────── Columnas nuevas ─────────
alter table public.stores add column if not exists logo_url text;
alter table public.stores add column if not exists active boolean not null default true;

-- ───────── Administradores ─────────
create table if not exists public.admins (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;
-- Sin políticas: nadie lee la tabla directamente; se consulta con is_admin().

create or replace function public.is_admin() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- ───────── Políticas ─────────
-- Tiendas: el público solo ve las activas; el dueño ve la suya; el admin ve y edita todas.
drop policy if exists stores_public_read on public.stores;
create policy stores_public_read on public.stores for select using (active);

drop policy if exists stores_owner_read on public.stores;
create policy stores_owner_read on public.stores for select to authenticated using (owner_id = auth.uid());

drop policy if exists stores_admin_all on public.stores;
create policy stores_admin_all on public.stores for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Productos: públicos solo si la tienda está activa.
drop policy if exists products_public_read on public.products;
create policy products_public_read on public.products for select
  using (active and exists (select 1 from public.stores s where s.id = store_id and s.active));

-- Admin: lectura de todo lo demás (para estadísticas y soporte).
drop policy if exists products_admin_read on public.products;
create policy products_admin_read on public.products for select to authenticated using (public.is_admin());
drop policy if exists orders_admin_read on public.orders;
create policy orders_admin_read on public.orders for select to authenticated using (public.is_admin());
drop policy if exists order_items_admin_read on public.order_items;
create policy order_items_admin_read on public.order_items for select to authenticated using (public.is_admin());

-- ───────── Crear pedido: rechaza tiendas suspendidas ─────────
create or replace function public.create_order(
  p_slug           text,
  p_customer_name  text,
  p_customer_phone text,
  p_note           text,
  p_items          jsonb
) returns table (order_id uuid, order_number integer, total numeric, whatsapp text, store_name text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_store   public.stores%rowtype;
  v_order   uuid;
  v_number  integer;
  v_total   numeric(10,2) := 0;
  v_item    jsonb;
  v_prod    public.products%rowtype;
  v_qty     integer;
begin
  select * into v_store from public.stores where slug = p_slug and active;
  if not found then raise exception 'Tienda no encontrada'; end if;

  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 50 then
    raise exception 'Pedido vacío o inválido';
  end if;

  perform pg_advisory_xact_lock(hashtext(v_store.id::text));
  select coalesce(max(number), 0) + 1 into v_number from public.orders where store_id = v_store.id;

  insert into public.orders (store_id, number, customer_name, customer_phone, note, total)
  values (v_store.id, v_number, left(trim(p_customer_name), 80), nullif(left(trim(p_customer_phone), 20), ''),
          nullif(left(trim(p_note), 500), ''), 0)
  returning id into v_order;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::integer;
    select * into v_prod from public.products
      where id = (v_item->>'product_id')::uuid and store_id = v_store.id and active;
    if not found or v_qty is null or v_qty < 1 or v_qty > 999 then
      raise exception 'Producto inválido en el pedido';
    end if;
    insert into public.order_items (order_id, product_id, name, unit_price, quantity)
    values (v_order, v_prod.id, v_prod.name, v_prod.price, v_qty);
    v_total := v_total + v_prod.price * v_qty;
  end loop;

  update public.orders set total = v_total where id = v_order;

  return query select v_order, v_number, v_total, v_store.whatsapp, v_store.name;
end;
$$;

-- ───────── Listado para el panel de administración ─────────
create or replace function public.admin_list_stores()
returns table (
  id uuid, slug text, name text, logo_url text, plan text, active boolean,
  created_at timestamptz, owner_email text, whatsapp text,
  products_count bigint, orders_count bigint, sales_total numeric
)
language plpgsql security definer stable set search_path = public, auth as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return query
    select s.id, s.slug, s.name, s.logo_url, s.plan, s.active, s.created_at,
           u.email::text, s.whatsapp,
           (select count(*) from public.products p where p.store_id = s.id),
           (select count(*) from public.orders o where o.store_id = s.id and o.status <> 'cancelled'),
           coalesce((select sum(o.total) from public.orders o where o.store_id = s.id and o.status <> 'cancelled'), 0)
    from public.stores s
    join auth.users u on u.id = s.owner_id
    order by s.created_at desc;
end;
$$;
revoke all on function public.admin_list_stores() from public;
grant execute on function public.admin_list_stores() to authenticated;

-- ───────── Tu usuario administrador ─────────
-- Reemplaza TU_CORREO por el correo con el que te registraste y ejecuta esta línea:
-- insert into public.admins (user_id) select id from auth.users where email = 'TU_CORREO' on conflict do nothing;
