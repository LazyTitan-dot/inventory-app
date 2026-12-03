begin;
create table retail_private.mcp_iphone_registrations_v1 (
  operation_id uuid primary key,
  actor_id uuid not null references auth.users(id),
  payload jsonb not null,
  receipt jsonb not null,
  created_at timestamptz not null default now()
);
create table retail_private.mcp_iphone_identifier_aliases_v1 (
  identifier_key text primary key,
  serial_id uuid not null references public.retail_unit_serials(id),
  kind text not null check(kind in ('imei1','imei2','manufacturer_serial')),
  unique(serial_id,kind)
);
alter table retail_private.mcp_iphone_registrations_v1 enable row level security;
alter table retail_private.mcp_iphone_identifier_aliases_v1 enable row level security;
revoke all on retail_private.mcp_iphone_registrations_v1, retail_private.mcp_iphone_identifier_aliases_v1 from public, anon, authenticated;
create function retail_private.mcp_valid_imei_v1(v text) returns boolean
language plpgsql immutable strict set search_path='' as $$
declare i integer; d integer; total integer:=0;
begin
 if v !~ '^[0-9]{15}$' or v='000000000000000' then return false; end if;
 for i in 1..15 loop
  d:=substring(v from i for 1)::integer;
  if i%2=0 then d:=d*2; if d>9 then d:=d-9; end if; end if;
  total:=total+d;
 end loop;
 return total%10=0;
end; $$;
revoke all on function retail_private.mcp_valid_imei_v1(text) from public,anon,authenticated;
-- Protect newly reserved device aliases from accidental reuse by the existing serial editor.
create function retail_private.mcp_guard_device_alias_v1() returns trigger
language plpgsql security definer set search_path='' as $$
declare k text;
begin
 if not new.active then return new; end if;
 k:=retail_private.barcode_key(new.serial);
 if k is null then return new; end if;
 perform pg_advisory_xact_lock(hashtextextended('sl-device-id-v1:'||k,0));
 if exists(select 1 from retail_private.mcp_iphone_identifier_aliases_v1 a where a.identifier_key=k and a.serial_id<>new.id) then
   raise exception 'La identificación pertenece a otra unidad registrada.' using errcode='23505';
 end if;
 return new;
end; $$;
revoke all on function retail_private.mcp_guard_device_alias_v1() from public,anon,authenticated;
create trigger mcp_guard_device_alias_v1 before insert or update of serial,active on public.retail_unit_serials
for each row execute function retail_private.mcp_guard_device_alias_v1();
create function retail_private.mcp_register_iphone_v1(op uuid,p jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  saved retail_private.mcp_iphone_registrations_v1;
  model_name text; color_name text; condition_name text; condition_label text;
  capacity integer; warranty integer; acquisition numeric; gross numeric; rate numeric; actual_rate numeric; net numeric;
  unlocked boolean; images jsonb; image_ref text; primary_imei text; secondary_imei text; manufacturer_serial text;
  keys text[]; k text; product_payload jsonb; product_result jsonb; serial_result jsonb;
  product_id uuid; variant_id uuid; unit_id uuid; available_count integer; receipt jsonb; sku text;
begin
 perform retail_private.require_role(array['owner','admin','inventory']);
 if op is null or jsonb_typeof(p) is distinct from 'object' or octet_length(p::text)>16000 then
   raise exception 'Solicitud inválida.' using errcode='22023';
 end if;
 perform pg_advisory_xact_lock(hashtextextended('sl-mcp-register-v1:'||op::text,0));
 select * into saved from retail_private.mcp_iphone_registrations_v1 where operation_id=op;
 if found then
  if saved.actor_id is distinct from auth.uid() or saved.payload is distinct from p then raise exception 'Operación ya utilizada con otros datos.'; end if;
  return saved.receipt;
 end if;
 if exists(select 1 from jsonb_object_keys(p) x where x not in
 ('model','capacity_gb','color','condition','unlocked','warranty_months','cost','final_price','expected_tax_rate','images','imei1','imei2','manufacturer_serial')) then
   raise exception 'Campos no permitidos.' using errcode='22023';
 end if;
 if jsonb_typeof(p->'model') is distinct from 'string' or jsonb_typeof(p->'color') is distinct from 'string'
 or jsonb_typeof(p->'condition') is distinct from 'string' or jsonb_typeof(p->'unlocked') is distinct from 'boolean'
 or jsonb_typeof(p->'capacity_gb') is distinct from 'number' or jsonb_typeof(p->'warranty_months') is distinct from 'number'
 or jsonb_typeof(p->'cost') is distinct from 'number' or jsonb_typeof(p->'final_price') is distinct from 'number'
 or jsonb_typeof(p->'expected_tax_rate') is distinct from 'number' or jsonb_typeof(p->'imei1') is distinct from 'string' then
   raise exception 'Completa los datos obligatorios.' using errcode='22023';
 end if;
 model_name:=p->>'model'; color_name:=p->>'color'; condition_name:=p->>'condition';
 if model_name !~ '^iPhone (Air|SE( [23])?|[0-9]{1,2}( Pro Max| Pro| Plus| mini|e)?)$'
 or color_name !~ '^[[:alpha:] -]{1,50}$' then raise exception 'Modelo o color inválido.'; end if;
 condition_label:=case condition_name when 'new' then 'Nuevo' when 'used_a_plus' then 'Usado A+' when 'used_a' then 'Usado A' when 'used_b' then 'Usado B' when 'used_ungraded' then 'Usado sin grado' when 'refurbished' then 'Reacondicionado' end;
 if condition_label is null then raise exception 'Confirma la condición física.'; end if;
 if (p->>'capacity_gb') !~ '^[0-9]+$' or (p->>'warranty_months') !~ '^[0-9]+$' then raise exception 'Capacidad o garantía inválida.'; end if;
 capacity:=(p->>'capacity_gb')::integer; warranty:=(p->>'warranty_months')::integer; unlocked:=(p->>'unlocked')::boolean;
 if capacity not in (16,32,64,128,256,512,1024,2048) or warranty not between 0 and 120 then raise exception 'Capacidad o garantía inválida.'; end if;
 acquisition:=(p->>'cost')::numeric; gross:=(p->>'final_price')::numeric; rate:=(p->>'expected_tax_rate')::numeric;
 if acquisition<=0 or gross<=0 or acquisition>999999999.99 or gross>999999999.99 or round(acquisition,2)<>acquisition or round(gross,2)<>gross or rate not between 0 and 100 then raise exception 'Confirma los precios y el ITBIS.'; end if;
 select tax_rate into actual_rate from public.retail_settings where id=true for share;
 if actual_rate is distinct from rate then raise exception 'La tasa de ITBIS cambió; revisa el precio.'; end if;
 net:=round(gross/(1+rate/100),2);
 if round(net*(1+rate/100),2)<>gross then raise exception 'El precio final no coincide con el redondeo del sistema.'; end if;
 images:=p->'images';
 if jsonb_typeof(images) is distinct from 'array' or jsonb_array_length(images)<>2 then raise exception 'Se requieren dos imágenes de Apple.'; end if;
 if images->0=images->1 then raise exception 'Las imágenes deben ser distintas.'; end if;
 for image_ref in select jsonb_array_elements_text(images) loop
   if image_ref is null or length(image_ref)>2048 or image_ref !~ '^https://(www\.apple\.com|images\.apple\.com|cdsassets\.apple\.com|store\.storeimages\.cdn-apple\.com)/[^[:space:]]+$' then raise exception 'Referencia de imagen no autorizada.'; end if;
 end loop;
 primary_imei:=p->>'imei1'; secondary_imei:=nullif(p->>'imei2',''); manufacturer_serial:=upper(nullif(p->>'manufacturer_serial',''));
 if not retail_private.mcp_valid_imei_v1(primary_imei) or (secondary_imei is not null and not retail_private.mcp_valid_imei_v1(secondary_imei)) or secondary_imei=primary_imei
 or (manufacturer_serial is not null and manufacturer_serial !~ '^[A-Z0-9]{4,32}$') then raise exception 'Identificación de dispositivo inválida.'; end if;
 keys:=array(select distinct retail_private.barcode_key(x) from unnest(array[primary_imei,secondary_imei,manufacturer_serial]) x where x is not null order by 1);
 if cardinality(keys)<>(1+case when secondary_imei is null then 0 else 1 end+case when manufacturer_serial is null then 0 else 1 end) then raise exception 'Identificaciones repetidas.'; end if;
 foreach k in array keys loop
   perform pg_advisory_xact_lock(hashtextextended('sl-device-id-v1:'||k,0));
   if exists(select 1 from retail_private.mcp_iphone_identifier_aliases_v1 a where a.identifier_key=k)
   or exists(select 1 from public.retail_unit_serials s where s.serial_key=k) then
     raise exception 'Una identificación ya está registrada. Revisa la unidad existente.' using errcode='23505';
   end if;
 end loop;
 sku:='SLMCP-'||upper(replace(op::text,'-',''));
 product_payload:=jsonb_build_object('category','phone','brand','Apple','model',model_name,
  'description','Apple '||model_name||' de '||capacity||' GB. Color '||color_name||'. '||condition_label||'. '||case when unlocked then 'Sin restricción de SIM.' else 'Con restricción de SIM.' end||' Imágenes de referencia del fabricante.',
  'warranty_months',warranty,'images',images,'expected_tax_rate',rate,
  'variants',jsonb_build_array(jsonb_build_object('name',capacity||' GB · '||color_name||' · '||condition_label,'sku',sku,'barcode',sku,'cost',acquisition,'price',net,'min_stock',0,'reorder_target',0,'active',true,'opening_quantity',1,'barcode_aliases','[]'::jsonb)));
 product_result:=public.retail_command(md5(op::text||':mcp-save-v1')::uuid,'save_product',product_payload);
 product_id:=(product_result->>'entity_id')::uuid;
 select v.id into strict variant_id from public.retail_variants v where v.product_id=mcp_register_iphone_v1.product_id and v.sku=mcp_register_iphone_v1.sku;
 serial_result:=public.retail_command(md5(op::text||':mcp-serial-v1')::uuid,'add_unit_serial',jsonb_build_object('variant_id',variant_id,'serial',primary_imei,'source','manual'));
 unit_id:=(serial_result#>>'{result,id}')::uuid;
 if unit_id is null or not exists(select 1 from public.retail_unit_serials s where s.id=unit_id and s.variant_id=mcp_register_iphone_v1.variant_id and s.serial=primary_imei and s.active and s.lifecycle='available') then raise exception 'No se pudo reconciliar la identificación.'; end if;
 insert into retail_private.mcp_iphone_identifier_aliases_v1(identifier_key,serial_id,kind) values(retail_private.barcode_key(primary_imei),unit_id,'imei1');
 if secondary_imei is not null then insert into retail_private.mcp_iphone_identifier_aliases_v1 values(retail_private.barcode_key(secondary_imei),unit_id,'imei2'); end if;
 if manufacturer_serial is not null then insert into retail_private.mcp_iphone_identifier_aliases_v1 values(retail_private.barcode_key(manufacturer_serial),unit_id,'manufacturer_serial'); end if;
 select s.available into strict available_count from public.retail_stocks s where s.variant_id=mcp_register_iphone_v1.variant_id;
 if available_count<>1 or exists(select 1 from storefront_private.publications pub where pub.product_id=mcp_register_iphone_v1.product_id and pub.published) then raise exception 'No se pudo reconciliar la existencia o la publicación.'; end if;
 receipt:=jsonb_build_object('operation_id',op,'product_id',product_id,'variant_id',variant_id,'serial_id',unit_id,'committed_available',available_count,'imei_suffix',right(primary_imei,4),'identifiers_registered',cardinality(keys),'published',false,'net_price',net,'final_price',gross);
 insert into retail_private.mcp_iphone_registrations_v1(operation_id,actor_id,payload,receipt) values(op,auth.uid(),p,receipt);
 return receipt;
end; $$;
revoke all on function retail_private.mcp_register_iphone_v1(uuid,jsonb) from public,anon,authenticated;
grant execute on function retail_private.mcp_register_iphone_v1(uuid,jsonb) to authenticated;
create function public.retail_register_iphone_v1(p_operation uuid,p_payload jsonb) returns jsonb
language sql security invoker set search_path='' as $$
 select retail_private.mcp_register_iphone_v1(p_operation,p_payload);
$$;
revoke all on function public.retail_register_iphone_v1(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.retail_register_iphone_v1(uuid,jsonb) to authenticated;
commit;
