-- Pedilo 0004: el administrador edita los límites de los planes desde su panel.
-- Ejecutar en Supabase → SQL Editor (es seguro volver a correrlo).

-- Guarda los límites del plan Gratis y del plan Pro. NULL = sin límite.
create or replace function public.admin_save_plan_limits(
  p_free_products integer, p_free_orders integer,
  p_pro_products  integer, p_pro_orders  integer
) returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if coalesce(p_free_products, 1) < 1 or coalesce(p_free_orders, 1) < 1
     or coalesce(p_pro_products, 1) < 1 or coalesce(p_pro_orders, 1) < 1 then
    raise exception 'Los límites deben ser 1 o más (déjalos vacíos para "sin límite")';
  end if;

  insert into public.plan_limits (plan, max_products, max_orders_month)
  values ('free', p_free_products, p_free_orders), ('pro', p_pro_products, p_pro_orders)
  on conflict (plan) do update
    set max_products = excluded.max_products, max_orders_month = excluded.max_orders_month;

  perform public.log_action('limits_saved', null, 'Plataforma', jsonb_build_object(
    'free_products', p_free_products, 'free_orders', p_free_orders,
    'pro_products', p_pro_products, 'pro_orders', p_pro_orders));
end;
$$;
revoke all on function public.admin_save_plan_limits(integer, integer, integer, integer) from public;
grant execute on function public.admin_save_plan_limits(integer, integer, integer, integer) to authenticated;

-- Deja constancia cuando el administrador cambia su propio correo o contraseña.
create or replace function public.admin_log_account_change(p_what text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  perform public.log_action('account_changed', null, 'Mi cuenta', jsonb_build_object('what', left(p_what, 60)));
end;
$$;
revoke all on function public.admin_log_account_change(text) from public;
grant execute on function public.admin_log_account_change(text) to authenticated;
