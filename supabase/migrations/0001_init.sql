-- Pedilo: esquema inicial
-- Ejecutar en Supabase (SQL Editor) o con `supabase db push`.

create extension if not exists "pgcrypto";

-- ───────── Tablas ─────────

create table public.stores (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references auth.users(id) on delete cascade,
  slug        text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{2,39}$'),
  name        text not null check (char_length(name) between 2 and 80),
  description text,
  whatsapp    text not null check (whatsapp ~ '^[0-9]{8,15}$'),  -- con código de país, ej. 59171234567
  qr_url      text,                                               -- imagen del QR bancario del vendedor
  plan        text not null default 'free' check (plan in ('free', 'pro')),
  created_at  timestamptz not null default now()
);
create index on public.stores (owner_id);

create table public.products (
  id          uuid primary key default gen_random_uuid(),
  store_id    uuid not null references public.stores(id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 120),
  description text,
  price       numeric(10,2) not null check (price >= 0),
  image_url   text,
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);
create index on public.products (store_id) where active;

create table public.orders (
  id              uuid primary key default gen_random_uuid(),
  store_id        uuid not null references public.stores(id) on delete cascade,
  number          integer not null,                      -- correlativo por tienda
  customer_name   text not null check (char_length(customer_name) between 1 and 80),
  customer_phone  text,
  note            text,
  total           numeric(10,2) not null check (total >= 0),
  status          text not null default 'pending' check (status in ('pending', 'delivered', 'cancelled')),
  paid            boolean not null default false,
  paid_at         timestamptz,
  created_at      timestamptz not null default now(),
  unique (store_id, number)
);
create index on public.orders (store_id, created_at desc);

create table public.order_items (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null references public.orders(id) on delete cascade,
  product_id  uuid references public.products(id) on delete set null,
  name        text not null,                             -- copia del nombre al momento de la compra
  unit_price  numeric(10,2) not null check (unit_price >= 0),
  quantity    integer not null check (quantity between 1 and 999)
);
create index on public.order_items (order_id);

create table public.daily_closings (
  id            uuid primary key default gen_random_uuid(),
  store_id      uuid not null references public.stores(id) on delete cascade,
  day           date not null,
  orders_count  integer not null,
  total_sales   numeric(10,2) not null,   -- pedidos no cancelados
  total_paid    numeric(10,2) not null,
  total_pending numeric(10,2) not null,
  closed_at     timestamptz not null default now(),
  unique (store_id, day)
);

-- ───────── Row Level Security ─────────

alter table public.stores          enable row level security;
alter table public.products        enable row level security;
alter table public.orders          enable row level security;
alter table public.order_items     enable row level security;
alter table public.daily_closings  enable row level security;

-- Tiendas: lectura pública (la tienda es un link público), escritura solo del dueño.
create policy stores_public_read  on public.stores for select using (true);
create policy stores_owner_insert on public.stores for insert to authenticated with check (owner_id = auth.uid());
create policy stores_owner_update on public.stores for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy stores_owner_delete on public.stores for delete to authenticated using (owner_id = auth.uid());

-- Productos: el público ve los activos, el dueño gestiona todos.
create policy products_public_read on public.products for select using (active);
create policy products_owner_all   on public.products for all to authenticated
  using (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid()))
  with check (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid()));

-- Pedidos, ítems y cierres: solo el dueño. Los clientes crean pedidos vía create_order().
create policy orders_owner_all on public.orders for all to authenticated
  using (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid()))
  with check (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid()));

create policy order_items_owner_all on public.order_items for all to authenticated
  using (exists (select 1 from public.orders o join public.stores s on s.id = o.store_id
                 where o.id = order_id and s.owner_id = auth.uid()))
  with check (exists (select 1 from public.orders o join public.stores s on s.id = o.store_id
                      where o.id = order_id and s.owner_id = auth.uid()));

create policy closings_owner_all on public.daily_closings for all to authenticated
  using (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid()))
  with check (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid()));

-- ───────── Funciones ─────────

-- Crea un pedido desde la tienda pública. Los precios se leen de la base de datos,
-- nunca del cliente, para que nadie pueda manipular el total.
-- p_items: [{"product_id": "...", "quantity": 2}, ...]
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
  select * into v_store from public.stores where slug = p_slug;
  if not found then raise exception 'Tienda no encontrada'; end if;

  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 50 then
    raise exception 'Pedido vacío o inválido';
  end if;

  -- Serializa la numeración por tienda.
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

revoke all on function public.create_order(text, text, text, text, jsonb) from public;
grant execute on function public.create_order(text, text, text, text, jsonb) to anon, authenticated;

-- Cierre del día (zona horaria de Bolivia). Idempotente: volver a cerrar recalcula.
create or replace function public.close_day(p_store_id uuid, p_day date default null)
returns public.daily_closings
language plpgsql
security invoker              -- respeta RLS: solo el dueño puede cerrar su tienda
set search_path = public
as $$
declare
  v_day date := coalesce(p_day, (now() at time zone 'America/La_Paz')::date);
  v_row public.daily_closings;
begin
  insert into public.daily_closings (store_id, day, orders_count, total_sales, total_paid, total_pending)
  select p_store_id, v_day,
         count(*)::integer,
         coalesce(sum(total), 0),
         coalesce(sum(total) filter (where paid), 0),
         coalesce(sum(total) filter (where not paid), 0)
  from public.orders
  where store_id = p_store_id
    and status <> 'cancelled'
    and (created_at at time zone 'America/La_Paz')::date = v_day
  on conflict (store_id, day) do update
    set orders_count  = excluded.orders_count,
        total_sales   = excluded.total_sales,
        total_paid    = excluded.total_paid,
        total_pending = excluded.total_pending,
        closed_at     = now()
  returning * into v_row;
  return v_row;
end;
$$;

-- Marca la fecha de pago automáticamente.
create or replace function public.set_paid_at() returns trigger language plpgsql as $$
begin
  if new.paid and not old.paid then new.paid_at := now();
  elsif not new.paid then new.paid_at := null; end if;
  return new;
end;
$$;
create trigger orders_paid_at before update of paid on public.orders
  for each row execute function public.set_paid_at();

-- ───────── Storage (fotos de productos y QR) ─────────

insert into storage.buckets (id, name, public) values ('store-assets', 'store-assets', true)
on conflict (id) do nothing;

create policy assets_public_read on storage.objects for select using (bucket_id = 'store-assets');
create policy assets_owner_write on storage.objects for insert to authenticated
  with check (bucket_id = 'store-assets' and (storage.foldername(name))[1] = auth.uid()::text);
create policy assets_owner_update on storage.objects for update to authenticated
  using (bucket_id = 'store-assets' and (storage.foldername(name))[1] = auth.uid()::text);
create policy assets_owner_delete on storage.objects for delete to authenticated
  using (bucket_id = 'store-assets' and (storage.foldername(name))[1] = auth.uid()::text);
