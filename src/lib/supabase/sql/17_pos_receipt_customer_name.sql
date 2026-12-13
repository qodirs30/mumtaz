BEGIN;
-- Keep the v2 signature, request equality, and existing function ACL.
CREATE OR REPLACE FUNCTION public.pos_pay_v2(p_workspace_id uuid,p_key uuid,p_sale jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
 prior public.pos_receipts%ROWTYPE;
 cashier uuid := (p_sale->>'p_cashier_id')::uuid;
 method text := p_sale->>'p_payment_method';
 tender numeric := (p_sale->>'received')::numeric;
 net numeric := (p_sale->>'p_total_amount')::numeric;
 customer text;
 posting jsonb; j uuid; ts timestamptz; lines jsonb; store jsonb; snapshot jsonb;
BEGIN
 PERFORM 1 FROM public.workspace_members WHERE workspace_id=p_workspace_id AND user_id=auth.uid()
  AND role IN ('owner','admin','cashier') FOR SHARE;
 IF NOT FOUND OR cashier IS DISTINCT FROM auth.uid() THEN RAISE insufficient_privilege; END IF;
 IF p_key IS NULL OR (p_sale ? 'p_workspace_id' AND (p_sale->>'p_workspace_id')::uuid IS DISTINCT FROM p_workspace_id)
 THEN RAISE invalid_parameter_value USING MESSAGE='Missing key or workspace mismatch'; END IF;
 -- Serialize retries before running any posting logic. The unique constraint is the durable invariant.
 PERFORM pg_advisory_xact_lock(hashtextextended(p_workspace_id::text || p_key::text,0));
 SELECT * INTO prior FROM public.pos_receipts WHERE workspace_id=p_workspace_id AND payment_key=p_key;
 IF FOUND THEN
  IF prior.request IS DISTINCT FROM p_sale THEN RAISE invalid_parameter_value USING MESSAGE='Payment key reused for another request'; END IF;
  RETURN prior.receipt;
 END IF;
 IF jsonb_typeof(p_sale->'received') IS DISTINCT FROM 'number' OR tender<net OR tender<>round(tender,2)
  OR tender>=1e17 OR (method<>'cash' AND tender<>net) THEN RAISE invalid_parameter_value USING MESSAGE='Invalid tender'; END IF;
 posting := public.pos_checkout_atomic(p_workspace_id,cashier,p_sale->'p_items',method,net,
  (p_sale->>'p_cash_account_id')::uuid,(p_sale->>'p_revenue_account_id')::uuid,
  (p_sale->>'p_inventory_account_id')::uuid,(p_sale->>'p_cogs_account_id')::uuid,
  CASE WHEN p_sale ? 'p_discount' THEN (p_sale->>'p_discount')::numeric ELSE 0 END);
 j := (posting->>'journal_id')::uuid;
 SELECT created_at INTO STRICT ts FROM public.journals WHERE id=j;
 SELECT jsonb_agg(jsonb_build_object('name',i.name,'sku',i.sku,'price',i.sell_price,'qty',(x.line->>'qty')::numeric) ORDER BY x.n)
 INTO lines FROM jsonb_array_elements(p_sale->'p_items') WITH ORDINALITY x(line,n)
 JOIN public.items i ON i.id=(x.line->>'item_id')::uuid AND i.workspace_id=p_workspace_id;
 SELECT jsonb_build_object('name',coalesce(s.name,w.name),'address',coalesce(s.address,''),'paper_mm',coalesce(s.paper_mm,58),'logo_path',s.logo_path)
 INTO STRICT store FROM public.workspaces w LEFT JOIN public.store_profiles s ON s.workspace_id=w.id WHERE w.id=p_workspace_id;
 snapshot := (posting-'journal_id'-'success') || jsonb_build_object('id',j,'at',ts,'lines',lines,'store',store,'received',tender,'method',method);
 IF method IN ('cash','qrish') AND jsonb_typeof(p_sale->'customer_name')='string' THEN
  customer := nullif(regexp_replace(p_sale->>'customer_name', '^[[:space:]]+|[[:space:]]+$', '', 'g'), '');
  IF customer IS NOT NULL THEN snapshot := snapshot || jsonb_build_object('customer_name',customer); END IF;
 END IF;
 INSERT INTO public.pos_receipts(workspace_id,id,payment_key,request,at,receipt,movement_count)
 VALUES(p_workspace_id,j,p_key,p_sale,ts,snapshot,(SELECT count(*) FROM public.stock_movements WHERE ref_type='pos_sale' AND ref_id=j));
 RETURN snapshot;
END $$;

-- Recover only explicitly recorded names, never infer from a journal or a cashier.
UPDATE public.pos_receipts SET receipt = receipt || jsonb_build_object('customer_name',nullif(regexp_replace(request->>'customer_name', '^[[:space:]]+|[[:space:]]+$', '', 'g'), ''))
WHERE receipt->>'method' IN ('cash','qrish') AND NOT receipt ? 'customer_name'
 AND jsonb_typeof(request->'customer_name')='string' AND nullif(regexp_replace(request->>'customer_name', '^[[:space:]]+|[[:space:]]+$', '', 'g'), '') IS NOT NULL;

-- Read-only rollout probe: absence/error must disable only the optional input.
CREATE FUNCTION public.pos_receipt_customer_name_supported() RETURNS boolean
LANGUAGE sql IMMUTABLE SECURITY INVOKER SET search_path='' AS $$ SELECT true $$;
REVOKE ALL ON FUNCTION public.pos_receipt_customer_name_supported() FROM PUBLIC,anon,service_role;
GRANT EXECUTE ON FUNCTION public.pos_receipt_customer_name_supported() TO authenticated;
NOTIFY pgrst,'reload schema';
COMMIT;
