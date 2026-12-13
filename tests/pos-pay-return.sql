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
 BEGIN PERFORM public.pos_pay_v2(w,k,s || '{"received":16}'); RAISE EXCEPTION 'accepted short tender';
 EXCEPTION WHEN invalid_parameter_value THEN NULL; END;
 BEGIN PERFORM public.pos_pay_v2(w,NULL,s); RAISE EXCEPTION 'keyless payment';
 EXCEPTION WHEN invalid_parameter_value THEN NULL; END;
 receipt := public.pos_pay_v2(w,k,s);
 BEGIN PERFORM public.pos_pay_v2(w,k,s || '{"received":21}'); RAISE EXCEPTION 'changed payload accepted';
 EXCEPTION WHEN invalid_parameter_value THEN NULL; END;
 IF receipt IS DISTINCT FROM public.pos_pay_v2(w,k,s) OR NOT receipt @> '{"subtotal":20,"discount":3,"total":17,"received":20,"method":"cash","store":{"name":"Checkout","address":"","paper_mm":58,"logo_path":null},"lines":[{"name":"Goods","sku":"sku","qty":2,"price":10}]}' THEN RAISE EXCEPTION 'receipt or retry mismatch'; END IF;
 IF NOT EXISTS(SELECT FROM public.pos_receipts WHERE workspace_id=w AND id=(probe.receipt->>'id')::uuid AND at=(probe.receipt->>'at')::timestamptz AND pos_receipts.receipt=probe.receipt) THEN RAISE EXCEPTION 'snapshot missing'; END IF;
END $$;
SET LOCAL request.jwt.claim.sub = '20000000-0000-0000-0000-000000000002';
DO $$ BEGIN
 IF EXISTS(SELECT id FROM public.pos_receipts) THEN RAISE EXCEPTION 'cross-workspace receipt leaked'; END IF;
END $$;
SET LOCAL request.jwt.claim.sub = '10000000-0000-0000-0000-000000000002';
-- Cashiers retain legacy checkout during expansion but cannot return sales.
DO $$ DECLARE r record; BEGIN
 SELECT id,workspace_id INTO STRICT r FROM public.pos_receipts;
 IF NOT has_function_privilege('authenticated','public.pos_checkout_atomic(uuid,uuid,jsonb,text,numeric,uuid,uuid,uuid,uuid,numeric)','execute') THEN RAISE EXCEPTION 'legacy checkout disabled during expansion'; END IF;
 BEGIN PERFORM public.pos_return_v2(r.workspace_id,r.id,'damaged'); RAISE EXCEPTION 'cashier returned sale';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
UPDATE public.workspace_members SET role='admin' WHERE user_id=auth.uid();
UPDATE public.items SET name='Renamed', avg_cost=9 WHERE sku='sku';
UPDATE public.journals SET txn_date=current_date-1 WHERE source_type='pos_sale';
-- Force a late failure and verify the refund does not leave a partial posting.
CREATE FUNCTION pg_temp.fail_return() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE SQLSTATE 'ZX001'; END $$;
CREATE TRIGGER fail_return BEFORE UPDATE ON public.pos_receipts FOR EACH ROW EXECUTE FUNCTION pg_temp.fail_return();
SET LOCAL ROLE authenticated;
DO $$ DECLARE r record; BEGIN
 SELECT workspace_id,id INTO STRICT r FROM public.pos_receipts;
 BEGIN PERFORM public.pos_return_v2(r.workspace_id,r.id,'damaged'); RAISE EXCEPTION 'missing failure'; EXCEPTION WHEN SQLSTATE 'ZX001' THEN NULL; END;
END $$;
RESET ROLE;
DROP TRIGGER fail_return ON public.pos_receipts;
SET LOCAL ROLE authenticated;
DO $$ DECLARE r record; BEGIN
 SELECT workspace_id,id INTO STRICT r FROM public.pos_receipts;
 PERFORM public.pos_return_v2(r.workspace_id,r.id,'damaged');
 PERFORM public.pos_return_v2(r.workspace_id,r.id,'retry');
END $$;
RESET ROLE;
DO $$ DECLARE r public.pos_receipts; BEGIN
 SELECT * INTO STRICT r FROM public.pos_receipts;
 IF r.returned_at IS NULL OR r.returned_by IS DISTINCT FROM auth.uid() OR r.return_reason IS DISTINCT FROM 'damaged'
 OR r.receipt#>>'{lines,0,name}' IS DISTINCT FROM 'Goods'
 OR (SELECT count(*) FROM public.journals)<>2
 OR NOT EXISTS(SELECT FROM public.journals WHERE id=r.reversal_id AND source_type='pos_sale' AND is_reversal AND source_id=r.id AND txn_date=current_date AND memo LIKE 'POS cash%' AND status='posted')
 OR (SELECT count(*) FROM public.journal_lines WHERE journal_id=r.reversal_id)<>4
 OR EXISTS(SELECT account_id,debit,credit FROM public.journal_lines WHERE journal_id=r.id EXCEPT ALL SELECT account_id,credit,debit FROM public.journal_lines WHERE journal_id=r.reversal_id)
 OR (SELECT count(*)<>1 OR min(qty_delta)<>2 OR min(unit_cost)<>4 FROM public.stock_movements WHERE ref_type='pos_return' AND ref_id=r.reversal_id)
 THEN RAISE EXCEPTION 'incomplete, duplicate or misdated refund'; END IF;
END $$;
ROLLBACK;