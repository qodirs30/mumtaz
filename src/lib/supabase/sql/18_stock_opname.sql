BEGIN;
-- Atomic, idempotent stock opname (penyesuaian stok fisik) for owner/admin.
-- Records a stock_movements row (ref_type = 'opname') and a balanced manual journal
-- when unit cost > 0 so inventory valuation stays reconciled without altering POS turnover.
CREATE OR REPLACE FUNCTION public.stock_opname_v1(
  p_workspace uuid,
  p_request uuid,
  p_item uuid,
  p_counted numeric,
  p_memo text
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  stock numeric;
  delta numeric;
  unit_cost numeric;
  val numeric;
  inv_account uuid;
  adj_account uuid;
  j uuid;
  v_avg numeric;
  v_cost numeric;
BEGIN
  PERFORM 1
  FROM public.workspace_members
  WHERE workspace_id = p_workspace
    AND user_id = auth.uid()
    AND role IN ('owner', 'admin')
  FOR SHARE;
  IF NOT FOUND THEN
    RAISE insufficient_privilege USING MESSAGE = 'Hanya pemilik atau admin yang dapat melakukan penyesuaian stok.';
  END IF;

  IF p_request IS NULL OR p_item IS NULL
     OR p_counted IS NULL OR NOT (p_counted >= 0 AND p_counted < 1e17 AND p_counted = trunc(p_counted))
     OR coalesce(length(trim(p_memo)), 0) NOT BETWEEN 1 AND 250 THEN
    RAISE invalid_parameter_value USING MESSAGE = 'Periksa jumlah stok fisik dan alasan penyesuaian.';
  END IF;

  SELECT avg_cost, cost_price
  INTO v_avg, v_cost
  FROM public.items
  WHERE id = p_item
    AND workspace_id = p_workspace
    AND kind = 'goods'
    AND track_stock
    AND is_active
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE invalid_parameter_value USING MESSAGE = 'Barang stok aktif tidak ditemukan.';
  END IF;

  SELECT coalesce(sum(qty_delta), 0) INTO stock
  FROM public.stock_movements
  WHERE item_id = p_item;

  delta := p_counted - stock;
  IF delta = 0 THEN
    RAISE invalid_parameter_value USING MESSAGE = 'Stok fisik sudah sama dengan stok sistem.';
  END IF;

  unit_cost := coalesce(nullif(v_avg, 0), v_cost, 0);
  val := round(abs(delta) * unit_cost, 2);

  -- Unique (workspace_id, journal_no) prevents duplicate adjustments on retry.
  INSERT INTO public.journals(workspace_id, journal_no, source_type, status, memo)
  VALUES (p_workspace, 'OPN-' || p_request, 'manual', 'posted', 'Stock opname: ' || trim(p_memo))
  RETURNING id INTO j;

  IF val > 0 THEN
    SELECT id INTO inv_account
    FROM public.coa_accounts
    WHERE workspace_id = p_workspace
      AND code = '1-2000'
      AND category = 'asset'
      AND NOT is_cash_bank
      AND is_active
    FOR SHARE;

    SELECT id INTO adj_account
    FROM public.coa_accounts
    WHERE workspace_id = p_workspace
      AND code IN ('6-1000', '5-1000')
      AND category = 'expense'
      AND NOT is_cash_bank
      AND is_active
    ORDER BY CASE WHEN code = '6-1000' THEN 0 ELSE 1 END
    LIMIT 1
    FOR SHARE;

    IF inv_account IS NULL OR adj_account IS NULL THEN
      RAISE check_violation USING MESSAGE = 'Periksa akun persediaan (1-2000) dan beban (6-1000/5-1000).';
    END IF;

    IF delta < 0 THEN
      INSERT INTO public.journal_lines(journal_id, account_id, debit, credit)
      VALUES (j, adj_account, val, 0), (j, inv_account, 0, val);
    ELSE
      INSERT INTO public.journal_lines(journal_id, account_id, debit, credit)
      VALUES (j, inv_account, val, 0), (j, adj_account, 0, val);
    END IF;
  END IF;

  INSERT INTO public.stock_movements(item_id, qty_delta, unit_cost, ref_type, ref_id)
  VALUES (p_item, delta, unit_cost, 'opname', j);

  RETURN jsonb_build_object(
    'journal_id', j,
    'previous_stock', stock,
    'counted_stock', p_counted,
    'delta', delta,
    'value', val
  );
END $$;

REVOKE ALL ON FUNCTION public.stock_opname_v1(uuid, uuid, uuid, numeric, text) FROM PUBLIC, anon, service_role;
GRANT EXECUTE ON FUNCTION public.stock_opname_v1(uuid, uuid, uuid, numeric, text) TO authenticated;
NOTIFY pgrst, 'reload schema';
COMMIT;
