-- Disposable PGlite verification for 18_stock_opname.sql
DO $$
DECLARE
  w uuid := '00000000-0000-0000-0000-000000000011';
  owner_u uuid := '00000000-0000-0000-0000-000000000021';
  cashier_u uuid := '00000000-0000-0000-0000-000000000022';
  it uuid := '00000000-0000-0000-0000-000000000031';
  req1 uuid := '00000000-0000-0000-0000-000000000101';
  req2 uuid := '00000000-0000-0000-0000-000000000102';
  res jsonb;
  s numeric;
  bal numeric;
  denied boolean := false;
  dup boolean := false;
  zero_err boolean := false;
BEGIN
  INSERT INTO public.workspaces(id, name, slug) VALUES (w, 'Opname Test', 'opname-test') ON CONFLICT DO NOTHING;
  INSERT INTO public.workspace_members(workspace_id, user_id, role) VALUES (w, owner_u, 'owner'), (w, cashier_u, 'cashier') ON CONFLICT DO NOTHING;
  INSERT INTO public.coa_accounts(workspace_id, code, name, category, is_cash_bank, is_system_account, is_active) VALUES
    (w, '1-2000', 'Persediaan', 'asset', false, true, true),
    (w, '6-1000', 'Beban Operasional', 'expense', false, true, true)
  ON CONFLICT DO NOTHING;
  INSERT INTO public.items(id, workspace_id, sku, name, kind, track_stock, cost_price, avg_cost, sell_price, is_active)
  VALUES (it, w, 'OPN-01', 'Barang Uji', 'goods', true, 10000, 10000, 15000, true)
  ON CONFLICT DO NOTHING;
  INSERT INTO public.stock_movements(item_id, qty_delta, unit_cost, ref_type) VALUES (it, 10, 10000, 'initial');

  -- 1. Cashier must be denied
  PERFORM set_config('request.jwt.claim.sub', cashier_u::text, true);
  BEGIN
    PERFORM public.stock_opname_v1(w, req1, it, 8, 'Rusak');
  EXCEPTION WHEN insufficient_privilege THEN
    denied := true;
  END;
  IF NOT denied THEN RAISE EXCEPTION 'Cashier should be denied stock opname'; END IF;

  -- 2. Owner adjusts 10 -> 8 (delta -2, value 20000)
  PERFORM set_config('request.jwt.claim.sub', owner_u::text, true);
  res := public.stock_opname_v1(w, req1, it, 8, '2 unit rusak');
  IF (res->>'delta')::numeric <> -2 OR (res->>'value')::numeric <> 20000 THEN
    RAISE EXCEPTION 'Unexpected shortage result: %', res;
  END IF;
  SELECT sum(qty_delta) INTO s FROM public.stock_movements WHERE item_id = it;
  IF s <> 8 THEN RAISE EXCEPTION 'Expected stock 8, got %', s; END IF;
  SELECT sum(debit) - sum(credit) INTO bal FROM public.journal_lines WHERE journal_id = (res->>'journal_id')::uuid;
  IF bal <> 0 THEN RAISE EXCEPTION 'Unbalanced journal: %', bal; END IF;

  -- 3. Duplicate request key must fail with unique_violation
  BEGIN
    PERFORM public.stock_opname_v1(w, req1, it, 8, '2 unit rusak');
  EXCEPTION WHEN unique_violation OR invalid_parameter_value THEN
    dup := true;
  END;
  IF NOT dup THEN RAISE EXCEPTION 'Duplicate request should fail'; END IF;

  -- 4. Zero diff must fail
  BEGIN
    PERFORM public.stock_opname_v1(w, req2, it, 8, 'Sama');
  EXCEPTION WHEN invalid_parameter_value THEN
    zero_err := true;
  END;
  IF NOT zero_err THEN RAISE EXCEPTION 'Zero diff should fail'; END IF;

  -- 5. Surplus 8 -> 11 (delta +3, value 30000)
  res := public.stock_opname_v1(w, req2, it, 11, 'Ketemu 3 unit di gudang');
  IF (res->>'delta')::numeric <> 3 OR (res->>'value')::numeric <> 30000 THEN
    RAISE EXCEPTION 'Unexpected surplus result: %', res;
  END IF;
  SELECT sum(qty_delta) INTO s FROM public.stock_movements WHERE item_id = it;
  IF s <> 11 THEN RAISE EXCEPTION 'Expected stock 11, got %', s; END IF;
  SELECT sum(debit) - sum(credit) INTO bal FROM public.journal_lines WHERE journal_id = (res->>'journal_id')::uuid;
  IF bal <> 0 THEN RAISE EXCEPTION 'Unbalanced surplus journal: %', bal; END IF;
END $$;
