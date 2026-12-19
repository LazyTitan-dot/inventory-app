-- Some installations have only the retail core. The hosted storefront order
-- tables and v1 RPCs predate the portable migrations in this repository.
DO $migration$
BEGIN
 IF to_regnamespace('storefront_private') IS NULL THEN
   RETURN;
 END IF;
 IF to_regprocedure('storefront_private.request_web_order_v1(jsonb)') IS NULL THEN
   RAISE EXCEPTION 'Missing the Storefront v1 order API';
 END IF;

 ALTER TABLE storefront_private.web_orders
   ADD COLUMN payment_method text CHECK (payment_method IN ('cash','transfer'));
 COMMENT ON COLUMN storefront_private.web_orders.payment_method IS
   'Customer preference at checkout. NULL for older clients. Never evidence of payment.';

 -- Preserve v1 service-role permissions and all canonical pricing, stock and retry checks.
CREATE OR REPLACE FUNCTION storefront_private.request_web_order_v1(j jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE oid uuid; nm text; ph text; em text; addr text; total bigint; item jsonb; existing storefront_private.web_orders; cat record; qty int; ids uuid[]; lines jsonb:='[]'::jsonb;
        preference text := j->>'paymentMethod';
BEGIN
 IF jsonb_typeof(j) IS DISTINCT FROM 'object' OR octet_length(j::text)>16000 OR NOT (j ?& array['id','name','phone','email','address','items','expectedTotalMinor']) OR (j-array['id','name','phone','email','address','items','expectedTotalMinor','paymentMethod'])<>'{}'::jsonb THEN RAISE EXCEPTION 'Solicitud inválida'; END IF;
 -- An omitted field is a legacy checkout. Explicit null, arbitrary values and staff fields are invalid.
 IF j ? 'paymentMethod' AND (jsonb_typeof(j->'paymentMethod') IS DISTINCT FROM 'string'
     OR preference NOT IN ('cash','transfer')) THEN
   RAISE EXCEPTION 'Forma de pago inválida';
 END IF;
 oid:=(j->>'id')::uuid; nm:=btrim(j->>'name'); ph:=regexp_replace(j->>'phone','[^0-9+]','','g'); em:=lower(btrim(j->>'email')); addr:=btrim(j->>'address');
 IF oid IS NULL OR nm IS NULL OR length(nm) NOT BETWEEN 2 AND 160 OR ph IS NULL OR ph !~ '^\+?[0-9]{8,15}$' OR em IS NULL OR length(em)>254 OR (em<>'' AND em !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$') OR addr IS NULL OR length(addr) NOT BETWEEN 5 AND 1000 OR jsonb_typeof(j->'items') IS DISTINCT FROM 'array' OR jsonb_array_length(j->'items') NOT BETWEEN 1 AND 20 OR jsonb_typeof(j->'expectedTotalMinor') IS DISTINCT FROM 'number' OR j->>'expectedTotalMinor' !~ '^[0-9]{1,16}$' THEN RAISE EXCEPTION 'Datos del pedido inválidos'; END IF;
 ph:=ltrim(ph,'+');
 PERFORM pg_advisory_xact_lock(hashtextextended('storefront-web-orders-request',0));
 SELECT * INTO existing FROM storefront_private.web_orders WHERE id=oid;
 IF FOUND THEN
 -- The preference participates in the original request's idempotency check.
 IF existing.payment_method IS DISTINCT FROM preference OR existing.customer_name<>nm OR existing.phone<>ph OR existing.email<>em OR existing.address<>addr OR existing.total_minor<>(j->>'expectedTotalMinor')::bigint OR
 (SELECT jsonb_agg(jsonb_build_object('variantId',i.variant_id,'quantity',i.quantity,'priceMinor',i.price_minor) ORDER BY i.variant_id) FROM storefront_private.web_order_items i WHERE i.order_id=oid) IS DISTINCT FROM (SELECT jsonb_agg(x ORDER BY (x->>'variantId')::uuid) FROM jsonb_array_elements(j->'items') x) THEN RAISE EXCEPTION 'Identificador ya utilizado'; END IF;
 RETURN jsonb_build_object('id',oid,'status','received');
 END IF;
 IF (SELECT count(*) FROM storefront_private.web_orders WHERE created_at>now()-interval '15 minutes')>=40 OR (SELECT count(*) FROM storefront_private.web_orders WHERE phone=ph AND created_at>now()-interval '1 hour')>=3 THEN RAISE EXCEPTION 'Demasiadas solicitudes' USING ERRCODE='54000'; END IF;
 IF EXISTS(SELECT 1 FROM jsonb_array_elements(j->'items') x WHERE jsonb_typeof(x) IS DISTINCT FROM 'object' OR NOT (x ?& ARRAY['variantId','quantity','priceMinor']) OR (x-ARRAY['variantId','quantity','priceMinor'])<>'{}'::jsonb OR jsonb_typeof(x->'quantity') IS DISTINCT FROM 'number' OR x->>'quantity' !~ '^[1-9]$' OR jsonb_typeof(x->'priceMinor') IS DISTINCT FROM 'number' OR x->>'priceMinor' !~ '^[0-9]{1,16}$') THEN RAISE EXCEPTION 'Artículos inválidos'; END IF;
 SELECT array_agg((x->>'variantId')::uuid) INTO ids FROM jsonb_array_elements(j->'items') x;
 IF cardinality(ids)<>(SELECT count(DISTINCT x) FROM unnest(ids) x) THEN RAISE EXCEPTION 'Variantes duplicadas'; END IF;
 total:=0;
 FOR item IN SELECT x FROM jsonb_array_elements(j->'items') x LOOP
  SELECT * INTO cat FROM storefront_private.catalog_v1 WHERE variant_id=(item->>'variantId')::uuid;
  qty:=(item->>'quantity')::int;
  IF NOT FOUND OR NOT cat.available OR cat.max_quantity<qty OR cat.price_minor<>(item->>'priceMinor')::bigint THEN RAISE EXCEPTION 'El precio o las existencias cambiaron' USING ERRCODE='40001'; END IF;
  total:=total+cat.price_minor::bigint*qty;
  lines:=lines||jsonb_build_array(jsonb_build_object('variant_id',cat.variant_id,'label',left(cat.brand||' '||cat.model||' · '||cat.variant_name,400),'quantity',qty,'price_minor',cat.price_minor::bigint));
 END LOOP;
 IF total<>(j->>'expectedTotalMinor')::bigint THEN RAISE EXCEPTION 'El total cambió' USING ERRCODE='40001'; END IF;
 INSERT INTO storefront_private.web_orders(id,customer_name,phone,email,address,total_minor,payment_method)
 VALUES(oid,nm,ph,em,addr,total,preference);
 INSERT INTO storefront_private.web_order_items(order_id,variant_id,label,quantity,price_minor) SELECT oid,x.variant_id,x.label,x.quantity,x.price_minor FROM jsonb_to_recordset(lines) x(variant_id uuid,label text,quantity int,price_minor bigint);
 INSERT INTO storefront_private.web_order_events(order_id,action) VALUES(oid,'request');
 RETURN jsonb_build_object('id',oid,'status','received');
END $function$;

 -- The existing role-checked list uses to_jsonb(o) and includes the new column
 -- automatically. It is capped at 150 rows. Resolve older receipts by primary key.
 CREATE FUNCTION storefront_private.find_web_order_v1(reference uuid)
 RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
 AS $find$
 BEGIN
   PERFORM retail_private.require_role(ARRAY['owner','admin']);
   RETURN coalesce((
     SELECT jsonb_build_array(to_jsonb(o) || jsonb_build_object('items', (
       SELECT jsonb_agg(to_jsonb(i) - 'order_id' ORDER BY i.variant_id)
         FROM storefront_private.web_order_items i WHERE i.order_id = o.id
     )))
     FROM storefront_private.web_orders o
     WHERE o.id = reference
   ), '[]'::jsonb);
 END $find$;

 CREATE FUNCTION public.storefront_find_order_v1(reference uuid)
 RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
 AS $api$ SELECT storefront_private.find_web_order_v1(reference) $api$;

 REVOKE ALL ON FUNCTION storefront_private.find_web_order_v1(uuid), public.storefront_find_order_v1(uuid)
   FROM PUBLIC, anon, authenticated, service_role;
 GRANT EXECUTE ON FUNCTION storefront_private.find_web_order_v1(uuid), public.storefront_find_order_v1(uuid)
   TO authenticated;

 NOTIFY pgrst, 'reload schema';
END $migration$;
