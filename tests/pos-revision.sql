-- Disposable database only, after migration 13.
BEGIN;
INSERT INTO public.workspaces(id,slug,name) VALUES ('10000000-0000-0000-0000-000000000001','checkout-test','Checkout');
INSERT INTO public.workspace_members(workspace_id,user_id,role) VALUES ('10000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000002','cashier');
INSERT INTO public.coa_accounts(id,workspace_id,code,name,category,is_cash_bank)
SELECT ('10000000-0000-0000-0000-00000000000'||n)::uuid,'10000000-0000-0000-0000-000000000001',n::text,c,c,n=3
FROM (VALUES (3,'asset'),(4,'revenue'),(5,'asset'),(6,'expense')) a(n,c);
INSERT INTO public.items(id,workspace_id,sku,name,sell_price,avg_cost) VALUES
 ('10000000-0000-0000-0000-000000000007','10000000-0000-0000-0000-000000000001','sku','Goods',10,4);
INSERT INTO public.stock_movements(item_id,qty_delta,unit_cost) VALUES ('10000000-0000-0000-0000-000000000007',2,4);
INSERT INTO public.pos_shifts(workspace_id,shift_code,cashier_name,opening_cash) VALUES ('10000000-0000-0000-0000-000000000001','test','Test',100);
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub = '10000000-0000-0000-0000-000000000002';
DO $$ <<probe>> DECLARE w uuid := '10000000-0000-0000-0000-000000000001'; k uuid := gen_random_uuid(); s jsonb := jsonb_build_object('p_cashier_id',auth.uid(),'p_items','[{"item_id":"10000000-0000-0000-0000-000000000007","qty":2,"unit_price":10}]'::jsonb,'p_payment_method','cash','p_total_amount',17,'p_discount',3,'received',20,'p_cash_account_id','10000000-0000-0000-0000-000000000003','p_revenue_account_id','10000000-0000-0000-0000-000000000004','p_inventory_account_id','10000000-0000-0000-0000-000000000005','p_cogs_account_id','10000000-0000-0000-0000-000000000006'); receipt jsonb;
BEGIN
 receipt:=public.pos_pay_v2(w,k,s);
 BEGIN PERFORM public.pos_revise_v2(w,(receipt->>'id')::uuid,k,'fix','{}'); RAISE EXCEPTION 'cashier allowed'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
UPDATE public.workspace_members SET role='admin' WHERE user_id=auth.uid();
INSERT INTO public.workspaces(id,slug,name) VALUES ('20000000-0000-0000-0000-000000000001','other-revision','Other');
INSERT INTO public.workspace_members(workspace_id,user_id,role) VALUES ('20000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000002','owner');
SELECT set_config('test.original_id',(SELECT id::text FROM public.pos_receipts),true);
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub='20000000-0000-0000-0000-000000000002';
DO $$ BEGIN
 BEGIN PERFORM public.pos_revise_v2('10000000-0000-0000-0000-000000000001',current_setting('test.original_id')::uuid,gen_random_uuid(),'test','{}'); RAISE EXCEPTION 'foreign owner allowed'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN PERFORM public.pos_revise_v2('20000000-0000-0000-0000-000000000001',current_setting('test.original_id')::uuid,gen_random_uuid(),'test','{}'); RAISE EXCEPTION 'foreign receipt allowed'; EXCEPTION WHEN no_data_found THEN NULL; END;
END $$;
SET LOCAL request.jwt.claim.sub='10000000-0000-0000-0000-000000000002';
SET LOCAL ROLE authenticated;
DO $$ DECLARE w uuid:='10000000-0000-0000-0000-000000000001'; id0 uuid; a jsonb; b jsonb; k uuid:=gen_random_uuid(); edits jsonb:='{"quantities":[1],"discount":2,"received":10}'; BEGIN
 SELECT id,receipt INTO STRICT id0,a FROM public.pos_receipts;
 BEGIN PERFORM public.pos_revise_v2(w,id0,k,'  ',edits); RAISE EXCEPTION 'blank reason'; EXCEPTION WHEN invalid_parameter_value THEN NULL; END;
 BEGIN PERFORM public.pos_revise_v2(w,id0,k,'fix',edits || '{"received":1}'); RAISE EXCEPTION 'short tender'; EXCEPTION WHEN invalid_parameter_value THEN NULL; END;
 IF EXISTS(SELECT FROM public.pos_receipts WHERE returned_at IS NOT NULL) THEN RAISE EXCEPTION 'partial return'; END IF;
 b:=public.pos_revise_v2(w,id0,k,'fix',edits);
 IF b IS DISTINCT FROM public.pos_revise_v2(w,id0,k,'fix',edits) OR NOT b @> '{"total":8,"received":10,"lines":[{"name":"Goods","qty":1}]}' THEN RAISE EXCEPTION 'retry or snapshot'; END IF;
 IF NOT EXISTS(SELECT FROM public.pos_receipts WHERE id=id0 AND receipt=a AND replaced_by=(b->>'id')::uuid AND return_reason='fix' AND returned_by=auth.uid()) OR NOT EXISTS(SELECT FROM public.pos_receipts WHERE id=(b->>'id')::uuid AND replaces=id0) THEN RAISE EXCEPTION 'missing audit'; END IF;
 BEGIN PERFORM public.pos_revise_v2(w,id0,k,'other',edits); RAISE EXCEPTION 'key conflict'; EXCEPTION WHEN invalid_parameter_value THEN NULL; END;
 BEGIN PERFORM public.pos_revise_v2(w,id0,gen_random_uuid(),'fix',edits); RAISE EXCEPTION 'double revision'; EXCEPTION WHEN check_violation THEN NULL; END;
END $$;
RESET ROLE;
DO $$ BEGIN IF (SELECT sum(qty_delta) FROM public.stock_movements)<>1 OR (SELECT count(*) FROM public.journals)<>3 OR EXISTS(SELECT FROM public.journal_lines GROUP BY journal_id HAVING sum(debit)<>sum(credit)) THEN RAISE EXCEPTION 'posting mismatch'; END IF; END $$;
ROLLBACK;
