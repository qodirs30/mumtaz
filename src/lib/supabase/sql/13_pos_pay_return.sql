BEGIN;
-- The posting engine still validates catalog prices, accounts, stock and shift.
-- Only the keyed RPC may invoke it on behalf of a cashier.
REVOKE ALL ON FUNCTION public.pos_checkout_atomic(uuid,uuid,jsonb,text,numeric,uuid,uuid,uuid,uuid,numeric)
 FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.pos_receipts (
 workspace_id uuid NOT NULL REFERENCES public.workspaces,
 id uuid PRIMARY KEY REFERENCES public.journals,
 payment_key uuid NOT NULL,
 request jsonb NOT NULL,
 at timestamptz NOT NULL,
 receipt jsonb NOT NULL,
 movement_count integer NOT NULL,
 returned_at timestamptz,
 returned_by uuid,
 return_reason text,
 reversal_id uuid UNIQUE REFERENCES public.journals,
 UNIQUE(workspace_id,payment_key)
);
CREATE INDEX pos_receipts_history ON public.pos_receipts(workspace_id,at DESC);
ALTER TABLE public.pos_receipts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.pos_receipts FROM PUBLIC,anon,authenticated,service_role;
GRANT SELECT(workspace_id,id,at,receipt,returned_at) ON public.pos_receipts TO authenticated;
CREATE POLICY receipt_history ON public.pos_receipts FOR SELECT TO authenticated
 USING(workspace_id IN (SELECT id FROM profile_private.memberships()));

CREATE FUNCTION public.pos_pay_v2(p_workspace_id uuid,p_key uuid,p_sale jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
 prior public.pos_receipts%ROWTYPE;
 cashier uuid := (p_sale->>'p_cashier_id')::uuid;
 method text := p_sale->>'p_payment_method';
 tender numeric := (p_sale->>'received')::numeric;
 net numeric := (p_sale->>'p_total_amount')::numeric;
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
 INSERT INTO public.pos_receipts(workspace_id,id,payment_key,request,at,receipt,movement_count)
 VALUES(p_workspace_id,j,p_key,p_sale,ts,snapshot,(SELECT count(*) FROM public.stock_movements WHERE ref_type='pos_sale' AND ref_id=j));
 RETURN snapshot;
END $$;
REVOKE ALL ON FUNCTION public.pos_pay_v2(uuid,uuid,jsonb) FROM PUBLIC,anon,service_role;
GRANT EXECUTE ON FUNCTION public.pos_pay_v2(uuid,uuid,jsonb) TO authenticated;

CREATE FUNCTION public.pos_return_v2(p_workspace_id uuid,p_receipt_id uuid,p_reason text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
 sale public.pos_receipts%ROWTYPE; reversal uuid := gen_random_uuid(); ts timestamptz; restored integer;
BEGIN
 PERFORM 1 FROM public.workspace_members WHERE workspace_id=p_workspace_id AND user_id=auth.uid()
  AND role IN ('owner','admin') FOR SHARE;
 IF NOT FOUND THEN RAISE insufficient_privilege USING MESSAGE='Only owners and admins can return sales'; END IF;
 IF p_reason IS NULL OR p_reason !~ '[^[:space:]]' THEN RAISE invalid_parameter_value USING MESSAGE='Return reason required'; END IF;
 SELECT * INTO STRICT sale FROM public.pos_receipts WHERE workspace_id=p_workspace_id AND id=p_receipt_id FOR UPDATE;
 IF sale.returned_at IS NOT NULL THEN
  RETURN jsonb_build_object('id',sale.id,'returned_at',sale.returned_at,'reversal_id',sale.reversal_id);
 END IF;
 -- Serialize stock changes with checkout in the same product lock order.
 PERFORM i.id FROM public.items i JOIN public.stock_movements m ON m.item_id=i.id
 WHERE i.workspace_id=p_workspace_id AND m.ref_type='pos_sale' AND m.ref_id=sale.id ORDER BY i.id FOR UPDATE OF i;
 ts := clock_timestamp();
 INSERT INTO public.journals(id,workspace_id,journal_no,txn_date,created_at,source_type,source_id,memo,status,is_reversal,pos_subtotal,pos_discount)
 VALUES(reversal,p_workspace_id,'RET-'||reversal,ts::date,ts,'pos_sale',sale.id,
  'POS '||(sale.receipt->>'method')||' / return '||sale.id,'posted',true,(sale.receipt->>'subtotal')::numeric,(sale.receipt->>'discount')::numeric);
 INSERT INTO public.journal_lines(journal_id,account_id,debit,credit,cost_center_id)
 SELECT reversal,account_id,credit,debit,cost_center_id FROM public.journal_lines WHERE journal_id=sale.id;
 INSERT INTO public.stock_movements(item_id,qty_delta,unit_cost,ref_type,ref_id)
 SELECT m.item_id,-m.qty_delta,m.unit_cost,'pos_return',reversal FROM public.stock_movements m
 JOIN public.items i ON i.id=m.item_id AND i.workspace_id=p_workspace_id
 WHERE m.ref_type='pos_sale' AND m.ref_id=sale.id;
 GET DIAGNOSTICS restored = ROW_COUNT;
 IF restored<>sale.movement_count THEN RAISE check_violation USING MESSAGE='Original stock movements missing'; END IF;
 UPDATE public.pos_receipts SET returned_at=ts,returned_by=auth.uid(),return_reason=btrim(p_reason),reversal_id=reversal WHERE id=sale.id;
 RETURN jsonb_build_object('id',sale.id,'returned_at',ts,'reversal_id',reversal);
END $$;
REVOKE ALL ON FUNCTION public.pos_return_v2(uuid,uuid,text) FROM PUBLIC,anon,service_role;
GRANT EXECUTE ON FUNCTION public.pos_return_v2(uuid,uuid,text) TO authenticated;
NOTIFY pgrst, 'reload schema';
COMMIT;
