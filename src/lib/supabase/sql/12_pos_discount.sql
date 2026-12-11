BEGIN;
-- Existing callers omit the trailing argument and receive zero discount.
ALTER TABLE public.journals ADD COLUMN IF NOT EXISTS pos_subtotal numeric(19,2),
 ADD COLUMN IF NOT EXISTS pos_discount numeric(19,0) NOT NULL DEFAULT 0 CHECK (pos_discount >= 0 AND (pos_discount = 0 OR (pos_subtotal IS NOT NULL AND pos_discount < pos_subtotal)));
DROP FUNCTION IF EXISTS public.pos_checkout_atomic(uuid,uuid,jsonb,text,numeric,uuid,uuid,uuid,uuid);
CREATE OR REPLACE FUNCTION public.pos_checkout_atomic(
 p_workspace_id uuid, p_cashier_id uuid, p_items jsonb, p_payment_method text,
 p_total_amount numeric, p_cash_account_id uuid, p_revenue_account_id uuid,
 p_inventory_account_id uuid, p_cogs_account_id uuid, p_discount numeric DEFAULT 0
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
 actor uuid := auth.uid(); j uuid := pg_catalog.gen_random_uuid(); line record;
 product public.items%ROWTYPE; sales numeric := 0; costs numeric := 0; available numeric;
 accounts integer; previous_item uuid;
BEGIN
 IF current_setting('transaction_isolation') NOT IN ('read committed','read uncommitted') THEN
   RAISE EXCEPTION 'Checkout requires READ COMMITTED' USING ERRCODE='25000';
 END IF;
 IF actor IS NULL OR p_cashier_id IS DISTINCT FROM actor THEN
   RAISE insufficient_privilege USING MESSAGE='Cashier identity mismatch';
 END IF;
 PERFORM 1 FROM public.workspace_members WHERE workspace_id=p_workspace_id AND user_id=actor
   AND role IN ('owner','admin','cashier') FOR SHARE;
 IF NOT FOUND THEN RAISE insufficient_privilege USING MESSAGE='Checkout not permitted'; END IF;
 PERFORM 1 FROM public.pos_shifts WHERE workspace_id=p_workspace_id AND status='open' FOR SHARE;
 IF NOT FOUND THEN RAISE check_violation USING MESSAGE='Buka shift sebelum membayar.'; END IF;
 IF p_payment_method IS NULL OR p_payment_method NOT IN ('cash','transfer','qrish') THEN
   RAISE invalid_parameter_value USING MESSAGE='Expected settled payment';
 END IF;
 IF jsonb_typeof(p_items) IS DISTINCT FROM 'array' THEN
   RAISE invalid_parameter_value USING MESSAGE='Expected cart array';
 END IF;
 IF jsonb_array_length(p_items)=0 THEN RAISE invalid_parameter_value USING MESSAGE='Empty cart'; END IF;
 SELECT count(*) INTO accounts FROM (
   SELECT id FROM public.coa_accounts WHERE workspace_id=p_workspace_id AND is_active AND (
     (id=p_cash_account_id AND category='asset' AND is_cash_bank) OR
     (id=p_revenue_account_id AND category='revenue') OR
     (id=p_inventory_account_id AND category='asset' AND NOT is_cash_bank) OR
     (id=p_cogs_account_id AND category='expense')) ORDER BY id FOR SHARE
 ) matched;
 IF accounts<>4 THEN RAISE invalid_parameter_value USING MESSAGE='Invalid checkout accounts'; END IF;
 -- Lock catalog rows in the same order for every checkout, then read the movement balance.
 FOR line IN SELECT * FROM jsonb_to_recordset(p_items) AS x(item_id uuid,qty numeric,unit_price numeric) ORDER BY item_id LOOP
   IF line.item_id IS NULL OR line.item_id=previous_item OR line.qty IS NULL OR NOT (line.qty>0 AND line.qty<1e17)
      OR line.qty<>round(line.qty,2) THEN RAISE invalid_parameter_value USING MESSAGE='Invalid or duplicate cart line'; END IF;
   previous_item := line.item_id;
   SELECT * INTO product FROM public.items WHERE workspace_id=p_workspace_id AND id=line.item_id FOR UPDATE;
   IF NOT FOUND OR product.sell_price IS NULL OR NOT (product.sell_price>=0 AND product.sell_price<1e17)
      OR line.unit_price IS DISTINCT FROM product.sell_price OR product.tax_rate IS DISTINCT FROM 0
      OR product.kind IS NULL OR product.track_stock IS NULL THEN
     RAISE invalid_parameter_value USING MESSAGE='Invalid item, unsupported tax, or stale price';
   END IF;
   sales := sales + round(line.qty * product.sell_price,2);
   IF product.kind='goods' AND product.track_stock THEN
     SELECT coalesce(sum(qty_delta),0) INTO available FROM public.stock_movements WHERE item_id=line.item_id;
     IF NOT (available>=line.qty AND available<'Infinity'::numeric) THEN RAISE check_violation USING MESSAGE='Insufficient or invalid stock'; END IF;
     IF product.avg_cost IS NULL OR NOT (product.avg_cost>=0 AND product.avg_cost<1e17) THEN
       RAISE invalid_parameter_value USING MESSAGE='Invalid average cost';
     END IF;
     costs := costs + round(line.qty * product.avg_cost,2);
     INSERT INTO public.stock_movements(item_id,qty_delta,unit_cost,ref_type,ref_id)
       VALUES(line.item_id,-line.qty,product.avg_cost,'pos_sale',j);
   END IF;
 END LOOP;
 IF p_discount IS NULL OR NOT (p_discount >= 0 AND p_discount = trunc(p_discount) AND p_discount < sales) THEN
   RAISE invalid_parameter_value USING MESSAGE='Diskon harus rupiah bulat dan lebih kecil dari subtotal.';
 END IF;
 IF sales-p_discount IS DISTINCT FROM p_total_amount THEN RAISE invalid_parameter_value USING MESSAGE='Checkout total mismatch'; END IF;
 INSERT INTO public.journals(id,workspace_id,journal_no,source_type,memo,status,pos_subtotal,pos_discount)
   VALUES(j,p_workspace_id,'POS-'||j,'pos_sale','POS '||p_payment_method||' / '||actor,'posted',sales,p_discount);
 INSERT INTO public.journal_lines(journal_id,account_id,debit,credit) VALUES
   (j,p_cash_account_id,p_total_amount,0),(j,p_revenue_account_id,0,p_total_amount);
 IF costs>0 THEN
   INSERT INTO public.journal_lines(journal_id,account_id,debit,credit) VALUES
     (j,p_cogs_account_id,costs,0),(j,p_inventory_account_id,0,costs);
 END IF;
 RETURN jsonb_build_object('success',true,'journal_id',j,'subtotal',sales,'discount',p_discount,'total',p_total_amount);
END $$;
REVOKE ALL ON FUNCTION public.pos_checkout_atomic(uuid,uuid,jsonb,text,numeric,uuid,uuid,uuid,uuid,numeric) FROM PUBLIC, anon, service_role;
GRANT EXECUTE ON FUNCTION public.pos_checkout_atomic(uuid,uuid,jsonb,text,numeric,uuid,uuid,uuid,uuid,numeric) TO authenticated;
NOTIFY pgrst, 'reload schema';
COMMIT;
