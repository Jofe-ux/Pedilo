-- Pedilo 0003: límites de plan, pagos de suscripción, categorías, stock, horario,
-- envíos, cupones, auditoría y avisos. Ejecutar en Supabase → SQL Editor.
-- Es seguro volver a correrlo.

-- ═════════ 1. Tienda: vencimiento de plan, horario y entregas ═════════
alter table public.stores add column if not exists plan_until timestamptz;
alter table public.stores add column if not exists accepting_orders boolean not null default true;
alter table public.stores add column if not exists hours jsonb;  -- {"mon":{"open":"08:00","close":"18:00"},...}; null = siempre abierta
alter table public.stores add column if not exists pickup_enabled boolean not null default true;
alter table public.stores add column if not exists delivery_enabled boolean not null default false;
alter table public.stores add column if not exists delivery_fee numeric(10,2) not null default 0 check (delivery_fee >= 0);

-- Plan efectivo: Pro solo mientras no esté vencido.
create or replace function public.store_plan(p_store_id uuid) returns text
language sql stable security definer set search_path = public as $$
  select case when s.plan = 'pro' and (s.plan_until is null or s.plan_until > now()) then 'pro' else 'free' end
  from public.stores s where s.id = p_store_id;
$$;

-- ¿Está abierta ahora? (hora de La Paz)
create or replace function public.store_is_open(p public.stores) returns boolean
language plpgsql stable set search_path = public as $$
declare
  lp timestamp := now() at time zone 'America/La_Paz';
  d jsonb;
begin
  if not p.accepting_orders then return false; end if;
  if p.hours is null then return true; end if;
  d := p.hours -> (array['sun','mon','tue','wed','thu','fri','sat'])[extract(dow from lp)::int + 1];
  if d is null or jsonb_typeof(d) <> 'object' then return false; end if;
  return lp::time >= (d->>'open')::time and lp::time <= (d->>'close')::time;
end;
$$;

-- Los vendedores no pueden darse a sí mismos plan Pro ni reactivar su tienda.
create or replace function public.protect_store_admin_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if tg_op = 'INSERT' then
      new.plan := 'free'; new.plan_until := null; new.active := true;
    else
      if new.plan is distinct from old.plan or new.plan_until is distinct from old.plan_until
         or new.active is distinct from old.active or new.owner_id is distinct from old.owner_id then
        raise exception 'No puedes cambiar el plan ni el estado de tu tienda';
      end if;
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists stores_protect on public.stores;
create trigger stores_protect before insert or update on public.stores
  for each row execute function public.protect_store_admin_fields();

-- ═════════ 2. Límites de plan y ajustes de la plataforma ═════════
create table if not exists public.plan_limits (
  plan             text primary key,
  max_products     integer,            -- null = sin límite
  max_orders_month integer
);
insert into public.plan_limits (plan, max_products, max_orders_month)
values ('free', 15, 30), ('pro', null, null) on conflict (plan) do nothing;
alter table public.plan_limits enable row level security;
drop policy if exists plan_limits_read on public.plan_limits;
create policy plan_limits_read on public.plan_limits for select using (true);

create table if not exists public.platform_settings (key text primary key, value text not null default '');
insert into public.platform_settings (key, value)
values ('pro_price', '40'), ('pro_days', '30'), ('pro_qr_url', '') on conflict (key) do nothing;
alter table public.platform_settings enable row level security;
drop policy if exists platform_settings_read on public.platform_settings;
create policy platform_settings_read on public.platform_settings for select using (true);

create or replace function public.enforce_product_limit() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_max integer; v_count integer;
begin
  select max_products into v_max from public.plan_limits where plan = public.store_plan(new.store_id);
  if v_max is not null then
    select count(*) into v_count from public.products where store_id = new.store_id;
    if v_count >= v_max then
      raise exception 'LIMIT_PRODUCTS: el plan gratis permite % productos', v_max;
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists products_limit on public.products;
create trigger products_limit before insert on public.products
  for each row execute function public.enforce_product_limit();

-- Uso actual de la tienda (para los medidores del panel).
create or replace function public.store_usage(p_store_id uuid)
returns table (plan text, plan_until timestamptz, max_products integer, max_orders_month integer,
               products_count bigint, orders_month bigint)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
declare v_plan text; v_start timestamptz;
begin
  if not exists (select 1 from public.stores s where s.id = p_store_id and (s.owner_id = auth.uid() or public.is_admin())) then
    raise exception 'forbidden';
  end if;
  v_plan := public.store_plan(p_store_id);
  v_start := date_trunc('month', now() at time zone 'America/La_Paz') at time zone 'America/La_Paz';
  return query
    select v_plan, (select s.plan_until from public.stores s where s.id = p_store_id),
           l.max_products, l.max_orders_month,
           (select count(*) from public.products p where p.store_id = p_store_id),
           (select count(*) from public.orders o where o.store_id = p_store_id and o.created_at >= v_start)
    from public.plan_limits l where l.plan = v_plan;
end;
$$;
revoke all on function public.store_usage(uuid) from public;
grant execute on function public.store_usage(uuid) to authenticated;

-- ═════════ 3. Categorías, stock y ofertas ═════════
create table if not exists public.categories (
  id         uuid primary key default gen_random_uuid(),
  store_id   uuid not null references public.stores(id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 40),
  position   integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists categories_store_idx on public.categories (store_id);
alter table public.categories enable row level security;
drop policy if exists categories_public_read on public.categories;
create policy categories_public_read on public.categories for select
  using (exists (select 1 from public.stores s where s.id = store_id and s.active));
drop policy if exists categories_owner_all on public.categories;
create policy categories_owner_all on public.categories for all to authenticated
  using (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid()))
  with check (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid()));
drop policy if exists categories_admin_read on public.categories;
create policy categories_admin_read on public.categories for select to authenticated using (public.is_admin());

alter table public.products add column if not exists category_id uuid references public.categories(id) on delete set null;
alter table public.products add column if not exists stock integer check (stock is null or stock >= 0);  -- null = sin control
alter table public.products add column if not exists compare_price numeric(10,2) check (compare_price is null or compare_price >= 0);

-- ═════════ 4. Pedidos: entrega, cupón y descuento ═════════
alter table public.orders add column if not exists delivery_type text not null default 'pickup' check (delivery_type in ('pickup', 'delivery'));
alter table public.orders add column if not exists delivery_address text;
alter table public.orders add column if not exists delivery_fee numeric(10,2) not null default 0;
alter table public.orders add column if not exists subtotal numeric(10,2) not null default 0;
alter table public.orders add column if not exists discount numeric(10,2) not null default 0;
alter table public.orders add column if not exists coupon_code text;
update public.orders set subtotal = total where subtotal = 0;

create table if not exists public.coupons (
  id         uuid primary key default gen_random_uuid(),
  store_id   uuid not null references public.stores(id) on delete cascade,
  code       text not null check (code ~ '^[A-Z0-9]{3,20}$'),
  kind       text not null check (kind in ('percent', 'fixed', 'bogo')),   -- bogo = lleva 2, paga 1 (mismo producto)
  value      numeric(10,2) not null default 0 check (value >= 0),
  min_total  numeric(10,2) not null default 0 check (min_total >= 0),
  max_uses   integer check (max_uses is null or max_uses > 0),
  uses       integer not null default 0,
  expires_at timestamptz,
  active     boolean not null default true,
  created_at timestamptz not null default now(),
  unique (store_id, code),
  check (kind <> 'percent' or value between 1 and 100)
);
alter table public.coupons enable row level security;
drop policy if exists coupons_owner_all on public.coupons;
create policy coupons_owner_all on public.coupons for all to authenticated
  using (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid()))
  with check (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid()));
drop policy if exists coupons_admin_read on public.coupons;
create policy coupons_admin_read on public.coupons for select to authenticated using (public.is_admin());

-- Calcula el descuento de un cupón (interno).
create or replace function public.calc_discount(p_store uuid, p_code text, p_lines jsonb, p_subtotal numeric)
returns table (coupon_id uuid, discount numeric, error text)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare c public.coupons%rowtype; v numeric(10,2) := 0;
begin
  select * into c from public.coupons where store_id = p_store and code = upper(trim(p_code)) and active;
  if not found then return query select null::uuid, 0::numeric, 'Cupón no válido'::text; return; end if;
  if c.expires_at is not null and c.expires_at < now() then
    return query select null::uuid, 0::numeric, 'El cupón está vencido'::text; return; end if;
  if c.max_uses is not null and c.uses >= c.max_uses then
    return query select null::uuid, 0::numeric, 'El cupón ya se agotó'::text; return; end if;
  if p_subtotal < c.min_total then
    return query select null::uuid, 0::numeric, ('Compra mínima de Bs ' || c.min_total)::text; return; end if;

  if c.kind = 'percent' then v := round(p_subtotal * c.value / 100, 2);
  elsif c.kind = 'fixed' then v := least(c.value, p_subtotal);
  else
    select coalesce(sum(floor((l->>'quantity')::numeric / 2) * (l->>'unit_price')::numeric), 0) into v
    from jsonb_array_elements(p_lines) l;
  end if;
  return query select c.id, v, null::text;
end;
$$;
revoke all on function public.calc_discount(uuid, text, jsonb, numeric) from public;

-- Vista previa del cupón para el cliente (no consume el cupón).
create or replace function public.check_coupon(p_slug text, p_code text, p_items jsonb)
returns table (discount numeric, error text)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare s public.stores%rowtype; v_sub numeric(10,2); v_lines jsonb; r record;
begin
  select * into s from public.stores where slug = p_slug and active;
  if not found then return query select 0::numeric, 'Tienda no encontrada'::text; return; end if;
  select coalesce(sum(p.price * (i->>'quantity')::int), 0),
         coalesce(jsonb_agg(jsonb_build_object('quantity', (i->>'quantity')::int, 'unit_price', p.price)), '[]'::jsonb)
    into v_sub, v_lines
  from jsonb_array_elements(p_items) i
  join public.products p on p.id = (i->>'product_id')::uuid and p.store_id = s.id and p.active;
  select * into r from public.calc_discount(s.id, p_code, v_lines, v_sub);
  return query select coalesce(r.discount, 0::numeric), r.error;
end;
$$;
revoke all on function public.check_coupon(text, text, jsonb) from public;
grant execute on function public.check_coupon(text, text, jsonb) to anon, authenticated;

-- ═════════ 5. Crear pedido (límites, horario, stock, entrega, cupón) ═════════
drop function if exists public.create_order(text, text, text, text, jsonb);
create or replace function public.create_order(
  p_slug             text,
  p_customer_name    text,
  p_customer_phone   text,
  p_note             text,
  p_items            jsonb,
  p_delivery_type    text default 'pickup',
  p_delivery_address text default null,
  p_coupon           text default null
) returns table (
  order_id uuid, order_number integer, store_id uuid, subtotal numeric, discount numeric,
  delivery_fee numeric, total numeric, whatsapp text, store_name text
)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare
  v_store  public.stores%rowtype;
  v_max    integer;
  v_count  integer;
  v_start  timestamptz;
  v_order  uuid;
  v_number integer;
  v_sub    numeric(10,2) := 0;
  v_disc   numeric(10,2) := 0;
  v_fee    numeric(10,2) := 0;
  v_total  numeric(10,2);
  v_item   jsonb;
  v_prod   public.products%rowtype;
  v_qty    integer;
  v_lines  jsonb := '[]'::jsonb;
  v_cp     record;
  v_code   text := null;
begin
  select * into v_store from public.stores where slug = p_slug and active;
  if not found then raise exception 'Tienda no encontrada'; end if;
  if not public.store_is_open(v_store) then raise exception 'La tienda no está recibiendo pedidos ahora'; end if;

  select max_orders_month into v_max from public.plan_limits where plan = public.store_plan(v_store.id);
  if v_max is not null then
    v_start := date_trunc('month', now() at time zone 'America/La_Paz') at time zone 'America/La_Paz';
    select count(*) into v_count from public.orders o where o.store_id = v_store.id and o.created_at >= v_start;
    if v_count >= v_max then raise exception 'Esta tienda alcanzó su límite de pedidos del mes'; end if;
  end if;

  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 50 then
    raise exception 'Pedido vacío o inválido';
  end if;

  if p_delivery_type = 'delivery' then
    if not v_store.delivery_enabled then raise exception 'Esta tienda no hace envíos'; end if;
    if coalesce(trim(p_delivery_address), '') = '' then raise exception 'Escribe la dirección de entrega'; end if;
    v_fee := v_store.delivery_fee;
  elsif p_delivery_type = 'pickup' then
    if not v_store.pickup_enabled then raise exception 'Esta tienda no tiene recojo en local'; end if;
  else
    raise exception 'Tipo de entrega inválido';
  end if;

  perform pg_advisory_xact_lock(hashtext(v_store.id::text));
  select coalesce(max(o.number), 0) + 1 into v_number from public.orders o where o.store_id = v_store.id;

  insert into public.orders (store_id, number, customer_name, customer_phone, note,
                             delivery_type, delivery_address, delivery_fee, subtotal, total)
  values (v_store.id, v_number, left(trim(p_customer_name), 80), nullif(left(trim(p_customer_phone), 20), ''),
          nullif(left(trim(p_note), 500), ''), p_delivery_type,
          nullif(left(trim(p_delivery_address), 200), ''), v_fee, 0, 0)
  returning id into v_order;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::integer;
    select * into v_prod from public.products p
      where p.id = (v_item->>'product_id')::uuid and p.store_id = v_store.id and p.active for update;
    if not found or v_qty is null or v_qty < 1 or v_qty > 999 then
      raise exception 'Producto inválido en el pedido';
    end if;
    if v_prod.stock is not null then
      if v_prod.stock < v_qty then raise exception 'No hay suficiente stock de %', v_prod.name; end if;
      update public.products set stock = stock - v_qty where id = v_prod.id;
    end if;
    insert into public.order_items (order_id, product_id, name, unit_price, quantity)
    values (v_order, v_prod.id, v_prod.name, v_prod.price, v_qty);
    v_sub := v_sub + v_prod.price * v_qty;
    v_lines := v_lines || jsonb_build_object('quantity', v_qty, 'unit_price', v_prod.price);
  end loop;

  if coalesce(trim(p_coupon), '') <> '' then
    select * into v_cp from public.calc_discount(v_store.id, p_coupon, v_lines, v_sub);
    if v_cp.error is not null then raise exception '%', v_cp.error; end if;
    v_disc := v_cp.discount;
    v_code := upper(trim(p_coupon));
    update public.coupons set uses = uses + 1 where id = v_cp.coupon_id;
  end if;

  v_total := greatest(v_sub - v_disc, 0) + v_fee;
  update public.orders set subtotal = v_sub, discount = v_disc, coupon_code = v_code, total = v_total
  where id = v_order;

  return query select v_order, v_number, v_store.id, v_sub, v_disc, v_fee, v_total, v_store.whatsapp, v_store.name;
end;
$$;
revoke all on function public.create_order(text, text, text, text, jsonb, text, text, text) from public;
grant execute on function public.create_order(text, text, text, text, jsonb, text, text, text) to anon, authenticated;

-- Al anular un pedido, el stock vuelve a la tienda.
create or replace function public.restore_stock_on_cancel() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'cancelled' and old.status <> 'cancelled' then
    update public.products p set stock = p.stock + i.quantity
    from public.order_items i
    where i.order_id = new.id and i.product_id = p.id and p.stock is not null;
  end if;
  return new;
end;
$$;
drop trigger if exists orders_restore_stock on public.orders;
create trigger orders_restore_stock after update of status on public.orders
  for each row execute function public.restore_stock_on_cancel();

-- ═════════ 6. Suscripciones (pago por QR con comprobante) ═════════
create table if not exists public.subscription_requests (
  id          uuid primary key default gen_random_uuid(),
  store_id    uuid not null references public.stores(id) on delete cascade,
  receipt_url text not null,
  amount      numeric(10,2),
  status      text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  admin_note  text,
  created_at  timestamptz not null default now(),
  reviewed_at timestamptz
);
create unique index if not exists subscription_one_pending on public.subscription_requests (store_id) where status = 'pending';
alter table public.subscription_requests enable row level security;
drop policy if exists subreq_owner_read on public.subscription_requests;
create policy subreq_owner_read on public.subscription_requests for select to authenticated
  using (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid()));
drop policy if exists subreq_owner_insert on public.subscription_requests;
create policy subreq_owner_insert on public.subscription_requests for insert to authenticated
  with check (status = 'pending' and exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid()));
drop policy if exists subreq_admin_read on public.subscription_requests;
create policy subreq_admin_read on public.subscription_requests for select to authenticated using (public.is_admin());

-- ═════════ 7. Registro de acciones (auditoría) ═════════
create table if not exists public.audit_log (
  id          uuid primary key default gen_random_uuid(),
  actor_id    uuid,
  actor_email text,
  action      text not null,
  store_id    uuid,
  store_label text,
  details     jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);
create index if not exists audit_log_created_idx on public.audit_log (created_at desc);
alter table public.audit_log enable row level security;
drop policy if exists audit_admin_read on public.audit_log;
create policy audit_admin_read on public.audit_log for select to authenticated using (public.is_admin());

create or replace function public.log_action(p_action text, p_store uuid, p_label text, p_details jsonb default '{}'::jsonb)
returns void language plpgsql security definer set search_path = public, auth as $$
begin
  insert into public.audit_log (actor_id, actor_email, action, store_id, store_label, details)
  values (auth.uid(), (select u.email::text from auth.users u where u.id = auth.uid()),
          p_action, p_store, p_label, coalesce(p_details, '{}'::jsonb));
end;
$$;
revoke all on function public.log_action(text, uuid, text, jsonb) from public;

-- ═════════ 8. Acciones de administrador (todas dejan registro) ═════════
create or replace function public.admin_set_store(p_store_id uuid, p_plan text, p_active boolean)
returns void language plpgsql security definer set search_path = public as $$
declare s public.stores%rowtype;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if p_plan not in ('free', 'pro') then raise exception 'Plan inválido'; end if;
  select * into s from public.stores where id = p_store_id;
  if not found then raise exception 'Tienda no encontrada'; end if;
  update public.stores
     set plan = p_plan,
         plan_until = case when p_plan = 'free' or p_plan <> s.plan then null else s.plan_until end,
         active = p_active
   where id = p_store_id;
  if p_plan <> s.plan then
    perform public.log_action('plan_changed', s.id, s.name, jsonb_build_object('from', s.plan, 'to', p_plan));
  end if;
  if p_active <> s.active then
    perform public.log_action(case when p_active then 'store_reactivated' else 'store_suspended' end, s.id, s.name);
  end if;
end;
$$;

create or replace function public.admin_delete_store(p_store_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare s public.stores%rowtype;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  select * into s from public.stores where id = p_store_id;
  if not found then raise exception 'Tienda no encontrada'; end if;
  perform public.log_action('store_deleted', s.id, s.name, jsonb_build_object('slug', s.slug));
  delete from public.stores where id = p_store_id;
end;
$$;

create or replace function public.admin_review_subscription(p_request_id uuid, p_approve boolean, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
declare r public.subscription_requests%rowtype; v_days integer; v_name text;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  select * into r from public.subscription_requests where id = p_request_id;
  if not found then raise exception 'Solicitud no encontrada'; end if;
  if r.status <> 'pending' then raise exception 'La solicitud ya fue revisada'; end if;
  select name into v_name from public.stores where id = r.store_id;

  update public.subscription_requests
     set status = case when p_approve then 'approved' else 'rejected' end,
         admin_note = nullif(trim(p_note), ''), reviewed_at = now()
   where id = p_request_id;

  if p_approve then
    select coalesce((select value::integer from public.platform_settings where key = 'pro_days'), 30) into v_days;
    update public.stores
       set plan = 'pro', plan_until = greatest(now(), coalesce(plan_until, now())) + make_interval(days => v_days)
     where id = r.store_id;
  end if;
  perform public.log_action(case when p_approve then 'payment_approved' else 'payment_rejected' end,
                            r.store_id, v_name, jsonb_build_object('request', r.id, 'note', p_note));
end;
$$;

create or replace function public.admin_save_settings(p_price numeric, p_days integer, p_qr text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if p_price < 0 or p_days < 1 then raise exception 'Valores inválidos'; end if;
  insert into public.platform_settings (key, value) values ('pro_price', p_price::text)
    on conflict (key) do update set value = excluded.value;
  insert into public.platform_settings (key, value) values ('pro_days', p_days::text)
    on conflict (key) do update set value = excluded.value;
  insert into public.platform_settings (key, value) values ('pro_qr_url', coalesce(p_qr, ''))
    on conflict (key) do update set value = excluded.value;
  perform public.log_action('settings_saved', null, 'Plataforma', jsonb_build_object('price', p_price, 'days', p_days));
end;
$$;

drop function if exists public.admin_list_stores();
create or replace function public.admin_list_stores()
returns table (
  id uuid, slug text, name text, logo_url text, plan text, plan_until timestamptz, active boolean,
  created_at timestamptz, owner_email text, whatsapp text,
  products_count bigint, orders_count bigint, sales_total numeric
)
language plpgsql stable security definer set search_path = public, auth as $$
#variable_conflict use_column
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return query
    select s.id, s.slug, s.name, s.logo_url, public.store_plan(s.id), s.plan_until, s.active, s.created_at,
           u.email::text, s.whatsapp,
           (select count(*) from public.products p where p.store_id = s.id),
           (select count(*) from public.orders o where o.store_id = s.id and o.status <> 'cancelled'),
           coalesce((select sum(o.total) from public.orders o where o.store_id = s.id and o.status <> 'cancelled'), 0)
    from public.stores s join auth.users u on u.id = s.owner_id
    order by s.created_at desc;
end;
$$;
revoke all on function public.admin_list_stores() from public;
grant execute on function public.admin_list_stores() to authenticated;

create or replace function public.admin_daily_stats(p_days integer default 30)
returns table (day date, orders bigint, sales numeric, new_stores bigint)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return query
    select gs::date,
           (select count(*) from public.orders o
             where o.status <> 'cancelled' and (o.created_at at time zone 'America/La_Paz')::date = gs::date),
           coalesce((select sum(o.total) from public.orders o
             where o.status <> 'cancelled' and (o.created_at at time zone 'America/La_Paz')::date = gs::date), 0),
           (select count(*) from public.stores s where (s.created_at at time zone 'America/La_Paz')::date = gs::date)
    from generate_series((now() at time zone 'America/La_Paz')::date - (p_days - 1),
                         (now() at time zone 'America/La_Paz')::date, interval '1 day') gs
    order by 1;
end;
$$;

revoke all on function public.admin_set_store(uuid, text, boolean) from public;
revoke all on function public.admin_delete_store(uuid) from public;
revoke all on function public.admin_review_subscription(uuid, boolean, text) from public;
revoke all on function public.admin_save_settings(numeric, integer, text) from public;
revoke all on function public.admin_daily_stats(integer) from public;
grant execute on function public.admin_set_store(uuid, text, boolean) to authenticated;
grant execute on function public.admin_delete_store(uuid) to authenticated;
grant execute on function public.admin_review_subscription(uuid, boolean, text) to authenticated;
grant execute on function public.admin_save_settings(numeric, integer, text) to authenticated;
grant execute on function public.admin_daily_stats(integer) to authenticated;

-- ═════════ 9. Avisos de pedidos (push) y tiempo real ═════════
create table if not exists public.push_subscriptions (
  id         uuid primary key default gen_random_uuid(),
  store_id   uuid not null references public.stores(id) on delete cascade,
  endpoint   text not null unique,
  p256dh     text not null,
  auth       text not null,
  created_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
drop policy if exists push_owner_all on public.push_subscriptions;
create policy push_owner_all on public.push_subscriptions for all to authenticated
  using (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid()))
  with check (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid()));

do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables
                     where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'orders') then
    alter publication supabase_realtime add table public.orders;
  end if;
end $$;
