-- Local test fixture for the pre-existing hosted order schema. Synthetic auth and published catalog only.
create role anon nologin;
create role authenticated nologin;
create role service_role nologin;
create schema retail_private;
create schema storefront_private;
grant usage on schema storefront_private to authenticated, service_role;

create function retail_private.require_role(roles text[]) returns text
language plpgsql stable set search_path='' as $$
declare acting text := current_setting('request.jwt.claim.role',true);
begin
 if acting is null or not (acting = any(roles)) then raise exception 'Acceso denegado' using errcode='42501'; end if;
 return acting;
end $$;

create table storefront_private.web_orders (
  id uuid primary key, status text not null default 'pending' check(status in ('pending','confirmed','cancelled','converted')),
  customer_name text not null, phone text not null, email text not null default '', address text not null,
  total_minor bigint not null check(total_minor>0), created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(), confirmed_at timestamptz, sale_id uuid unique,
  check ((status='converted')=(sale_id is not null))
);
create table storefront_private.web_order_items (
  order_id uuid not null references storefront_private.web_orders, variant_id uuid not null,
  label text not null, quantity int not null check(quantity between 1 and 9), price_minor bigint not null check(price_minor>0),
  primary key(order_id, variant_id)
);
create table storefront_private.web_order_events (
  id bigint generated always as identity primary key, order_id uuid not null references storefront_private.web_orders,
  actor_id uuid, action text not null, at timestamptz not null default now()
);
alter table storefront_private.web_orders enable row level security;
alter table storefront_private.web_order_items enable row level security;
alter table storefront_private.web_order_events enable row level security;
create table storefront_private.catalog_v1 (
  variant_id uuid primary key, brand text, model text, variant_name text, available boolean, max_quantity int, price_minor bigint
);

-- Hosted signatures and list behavior. The migration replaces the private request function.
create function storefront_private.request_web_order_v1(j jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
begin raise exception 'Apply the order migration before testing writes'; end $$;
CREATE OR REPLACE FUNCTION storefront_private.list_web_orders_v1()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
 PERFORM retail_private.require_role(array['owner','admin']);
 RETURN coalesce((SELECT jsonb_agg(to_jsonb(o)||jsonb_build_object('items',(SELECT jsonb_agg(to_jsonb(i)-'order_id' ORDER BY i.variant_id) FROM storefront_private.web_order_items i WHERE i.order_id=o.id)) ORDER BY o.created_at DESC) FROM (SELECT * FROM storefront_private.web_orders ORDER BY created_at DESC LIMIT 150)o),'[]'::jsonb);
END $function$;
CREATE OR REPLACE FUNCTION public.storefront_list_orders_v1()
 RETURNS jsonb
 LANGUAGE sql
 SET search_path TO ''
AS $function$ SELECT storefront_private.list_web_orders_v1() $function$;
CREATE OR REPLACE FUNCTION public.storefront_request_order_v1(order_data jsonb)
 RETURNS jsonb
 LANGUAGE sql
 SET search_path TO ''
AS $function$ SELECT storefront_private.request_web_order_v1(order_data) $function$;
revoke all on function storefront_private.request_web_order_v1(jsonb), public.storefront_request_order_v1(jsonb),
  storefront_private.list_web_orders_v1(), public.storefront_list_orders_v1() from public;
grant execute on function storefront_private.request_web_order_v1(jsonb), public.storefront_request_order_v1(jsonb) to service_role;
grant execute on function storefront_private.list_web_orders_v1(), public.storefront_list_orders_v1() to authenticated;
set search_path = storefront_private, public;
