-- Disposable database only, after migrations 01–15 and 17.
BEGIN;
INSERT INTO public.workspaces(id,slug,name) VALUES ('10000000-0000-0000-0000-000000000001','checkout-test','Checkout');
INSERT INTO public.workspace_members(workspace_id,user_id,role) VALUES ('10000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000002','admin');
INSERT INTO public.coa_accounts(id,workspace_id,code,name,category,is_cash_bank)
SELECT ('10000000-0000-0000-0000-00000000000'||n)::uuid,'10000000-0000-0000-0000-000000000001',n::text,c,c,n=3
FROM (VALUES (3,'asset'),(4,'revenue'),(5,'asset'),(6,'expense')) a(n,c);
INSERT INTO public.items(id,workspace_id,sku,name,sell_price,avg_cost) VALUES
 ('10000000-0000-0000-0000-000000000007','10000000-0000-0000-0000-000000000001','sku','Goods',10,4);
INSERT INTO public.stock_movements(item_id,qty_delta,unit_cost) VALUES ('10000000-0000-0000-0000-000000000007',3,4);
INSERT INTO public.pos_shifts(workspace_id,shift_code,cashier_name,opening_cash) VALUES ('10000000-0000-0000-0000-000000000001','test','Test',100);
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub = '10000000-0000-0000-0000-000000000002';
DO $$ DECLARE
 w uuid := '10000000-0000-0000-0000-000000000001';
 s jsonb := jsonb_build_object('p_cashier_id',auth.uid(),'p_items','[{"item_id":"10000000-0000-0000-0000-000000000007","qty":2,"unit_price":10}]'::jsonb,'p_payment_method','cash','p_total_amount',17,'p_discount',3,'received',20,'p_cash_account_id','10000000-0000-0000-0000-000000000003','p_revenue_account_id','10000000-0000-0000-0000-000000000004','p_inventory_account_id','10000000-0000-0000-0000-000000000005','p_cogs_account_id','10000000-0000-0000-0000-000000000006');
 method text; k uuid; req jsonb; original jsonb; replacement jsonb;
 edits jsonb; rev uuid;
BEGIN
 FOREACH method IN ARRAY ARRAY['cash','qrish'] LOOP
  k:=gen_random_uuid(); rev:=gen_random_uuid();
  req:=s || jsonb_build_object('p_payment_method',method,'received',17,'customer_name','  Nur Aisyah  ');
  original:=public.pos_pay_v2(w,k,req);
  IF original->>'customer_name' IS DISTINCT FROM 'Nur Aisyah' THEN RAISE EXCEPTION 'customer missing: %',method; END IF;
  IF original IS DISTINCT FROM public.pos_pay_v2(w,k,req) THEN RAISE EXCEPTION 'pay replay'; END IF;
  BEGIN PERFORM public.pos_pay_v2(w,k,req || '{"customer_name":"Other"}'); RAISE EXCEPTION 'accepted conflicting name'; EXCEPTION WHEN invalid_parameter_value THEN NULL; END;
  edits:='{"quantities":[1],"discount":0,"received":10}';
  replacement:=public.pos_revise_v2(w,(original->>'id')::uuid,rev,'fix',edits);
  IF replacement->>'customer_name' IS DISTINCT FROM 'Nur Aisyah' OR replacement IS DISTINCT FROM public.pos_revise_v2(w,(original->>'id')::uuid,rev,'fix',edits) THEN RAISE EXCEPTION 'revision replay'; END IF;
  IF (SELECT count(id) FROM public.pos_receipts WHERE receipt IN (original,replacement))<>2 THEN RAISE EXCEPTION 'reprint mismatch'; END IF;
 END LOOP;
END $$;
RESET ROLE;
DO $$ BEGIN
 IF (SELECT count(*) FROM public.journals)<>6 OR (SELECT count(*) FROM public.stock_movements WHERE ref_type IN ('pos_sale','pos_return'))<>6 OR (SELECT sum(qty_delta) FROM public.stock_movements)<>1 OR EXISTS(SELECT FROM public.journal_lines GROUP BY journal_id HAVING sum(debit)<>sum(credit)) THEN RAISE EXCEPTION 'journal/stock mismatch'; END IF;
END $$;
ROLLBACK;
