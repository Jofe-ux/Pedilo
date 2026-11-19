-- Pedilo 0005: sugerencias, errores y mensajes de los vendedores hacia el administrador.
-- Ejecutar en Supabase → SQL Editor (es seguro volver a correrlo).

create table if not exists public.feedback (
  id          uuid primary key default gen_random_uuid(),
  store_id    uuid not null references public.stores(id) on delete cascade,
  kind        text not null default 'idea' check (kind in ('idea', 'bug', 'other')),
  message     text not null check (char_length(btrim(message)) between 3 and 2000),
  image_url   text,
  status      text not null default 'new' check (status in ('new', 'read', 'resolved')),
  admin_reply text,
  replied_at  timestamptz,
  reply_seen  boolean not null default true,   -- false cuando hay una respuesta que el vendedor aún no vio
  created_at  timestamptz not null default now()
);
create index if not exists feedback_status_idx on public.feedback (status, created_at desc);
create index if not exists feedback_store_idx on public.feedback (store_id, created_at desc);

alter table public.feedback enable row level security;

-- El vendedor ve y crea los de su tienda; no puede fijar estado ni respuesta.
drop policy if exists feedback_owner_read on public.feedback;
create policy feedback_owner_read on public.feedback for select to authenticated
  using (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid()));

drop policy if exists feedback_owner_insert on public.feedback;
create policy feedback_owner_insert on public.feedback for insert to authenticated
  with check (status = 'new' and admin_reply is null and replied_at is null and reply_seen = true
              and exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid()));

drop policy if exists feedback_admin_read on public.feedback;
create policy feedback_admin_read on public.feedback for select to authenticated using (public.is_admin());

-- El administrador cambia el estado y/o responde.
create or replace function public.admin_update_feedback(p_id uuid, p_status text, p_reply text default null)
returns void language plpgsql security definer set search_path = public as $$
declare f public.feedback%rowtype; v_name text; v_reply text := nullif(btrim(p_reply), '');
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if p_status not in ('new', 'read', 'resolved') then raise exception 'Estado inválido'; end if;
  select * into f from public.feedback where id = p_id;
  if not found then raise exception 'Mensaje no encontrado'; end if;
  select name into v_name from public.stores where id = f.store_id;

  update public.feedback
     set status = p_status,
         admin_reply = coalesce(v_reply, admin_reply),
         replied_at = case when v_reply is not null then now() else replied_at end,
         reply_seen = case when v_reply is not null then false else reply_seen end
   where id = p_id;

  if v_reply is not null then
    perform public.log_action('feedback_replied', f.store_id, v_name, jsonb_build_object('kind', f.kind));
  elsif p_status <> f.status then
    perform public.log_action('feedback_' || p_status, f.store_id, v_name, jsonb_build_object('kind', f.kind));
  end if;
end;
$$;
revoke all on function public.admin_update_feedback(uuid, text, text) from public;
grant execute on function public.admin_update_feedback(uuid, text, text) to authenticated;

-- El vendedor marca como vistas las respuestas de su tienda.
create or replace function public.mark_feedback_seen() returns void
language sql security definer set search_path = public as $$
  update public.feedback f set reply_seen = true
   where not f.reply_seen
     and exists (select 1 from public.stores s where s.id = f.store_id and s.owner_id = auth.uid());
$$;
revoke all on function public.mark_feedback_seen() from public;
grant execute on function public.mark_feedback_seen() to authenticated;
