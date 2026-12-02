-- Run as migration owner in a disposable Supabase database, after 01-06.
BEGIN;
DO $$ BEGIN
 IF has_function_privilege('anon','public.pos_checkout_atomic(uuid,uuid,jsonb,text,numeric,uuid,uuid,uuid,uuid)','EXECUTE') THEN
   RAISE EXCEPTION 'anon can execute checkout';
 END IF;
END $$;
INSERT INTO public.workspaces(id,slug,name) VALUES ('10000000-0000-0000-0000-000000000001','checkout-test','Checkout');
INSERT INTO public.workspace_members(workspace_id,user_id,role) VALUES ('10000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000002','cashier');
INSERT INTO public.coa_accounts(id,workspace_id,code,name,category,is_cash_bank)
SELECT ('10000000-0000-0000-0000-00000000000'||n)::uuid,'10000000-0000-0000-0000-000000000001',n::text,c,c,n=3
FROM (VALUES (3,'asset'),(4,'revenue'),(5,'asset'),(6,'expense')) a(n,c);
INSERT INTO public.items(id,workspace_id,sku,name,sell_price,avg_cost) VALUES
 ('10000000-0000-0000-0000-000000000007','10000000-0000-0000-0000-000000000001','sku','Goods',10,4);
INSERT INTO public.stock_movements(item_id,qty_delta,unit_cost) VALUES ('10000000-0000-0000-0000-000000000007',2,4);
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub = '10000000-0000-0000-0000-000000000002';
DO $$ DECLARE
 w uuid := '10000000-0000-0000-0000-000000000001'; u uuid := auth.uid();
 a uuid := '10000000-0000-0000-0000-000000000003'; b uuid := '10000000-0000-0000-0000-000000000004';
 c uuid := '10000000-0000-0000-0000-000000000005'; d uuid := '10000000-0000-0000-0000-000000000006';
 cart jsonb := '[{"item_id":"10000000-0000-0000-0000-000000000007","qty":2,"unit_price":10}]'; receipt jsonb;
BEGIN
 BEGIN PERFORM public.pos_checkout_atomic(w,w,cart,'cash',20,a,b,c,d); RAISE EXCEPTION 'accepted wrong cashier';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN PERFORM public.pos_checkout_atomic(u,u,cart,'cash',20,a,b,c,d); RAISE EXCEPTION 'accepted nonmember';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN PERFORM public.pos_checkout_atomic(w,u,cart,'cash',20,a,b,a,d); RAISE EXCEPTION 'accepted wrong inventory account';
 EXCEPTION WHEN invalid_parameter_value THEN NULL; END;
 BEGIN PERFORM public.pos_checkout_atomic(w,u,jsonb_set(cart,'{0,unit_price}','9'),'cash',18,a,b,c,d); RAISE EXCEPTION 'accepted stale catalog price';
 EXCEPTION WHEN invalid_parameter_value THEN NULL; END;
 BEGIN PERFORM public.pos_checkout_atomic(w,u,cart,'cash',19,a,b,c,d); RAISE EXCEPTION 'accepted wrong total';
 EXCEPTION WHEN invalid_parameter_value THEN NULL; END;
 receipt := public.pos_checkout_atomic(w,u,cart,'cash',20,a,b,c,d);
 IF (receipt->>'success')::boolean IS DISTINCT FROM true OR receipt->>'journal_id' IS NULL THEN RAISE EXCEPTION 'bad receipt'; END IF;
 BEGIN PERFORM public.pos_checkout_atomic(w,u,cart,'cash',20,a,b,c,d); RAISE EXCEPTION 'accepted insufficient stock';
 EXCEPTION WHEN check_violation THEN NULL; END;
END $$;
RESET ROLE;
DO $$ DECLARE j uuid; BEGIN
 SELECT id INTO STRICT j FROM public.journals WHERE workspace_id='10000000-0000-0000-0000-000000000001' AND status='posted';
 IF (SELECT count(*)<>4 OR sum(debit)<>28 OR sum(credit)<>28 FROM public.journal_lines WHERE journal_id=j)
 OR (SELECT count(*)<>1 OR min(qty_delta)<>-2 OR min(unit_cost)<>4 FROM public.stock_movements WHERE ref_id=j) THEN
   RAISE EXCEPTION 'incorrect postings';
 END IF;
END $$;
ROLLBACK;
