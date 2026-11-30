
-- POS Checkout Atomic Function
-- Fungsi ini membungkus Penjualan, Stok, dan Jurnal dalam satu transaksi database.

create or replace function pos_checkout_atomic(
  p_workspace_id uuid,
  p_cashier_id uuid,
  p_items jsonb, -- array of {item_id, qty, unit_price}
  p_payment_method text,
  p_total_amount numeric,
  p_cash_account_id uuid,
  p_revenue_account_id uuid,
  p_inventory_account_id uuid,
  p_cogs_account_id uuid
) returns jsonb as $$
declare
  v_journal_id uuid;
  v_item record;
  v_total_cogs numeric := 0;
  v_current_avg_cost numeric;
begin
  -- 1. Buat Journal Entry Utama
  insert into journals (workspace_id, journal_no, source_type, memo, status)
  values (p_workspace_id, 'POS-' || to_char(now(), 'YYYYMMDD-HH24MISS'), 'pos_sale', 'Penjualan POS', 'posted')
  returning id into v_journal_id;

  -- 2. Debit Kas / Bank
  insert into journal_lines (journal_id, account_id, debit, credit)
  values (v_journal_id, p_cash_account_id, p_total_amount, 0);

  -- 3. Kredit Pendapatan
  insert into journal_lines (journal_id, account_id, debit, credit)
  values (v_journal_id, p_revenue_account_id, 0, p_total_amount);

  -- 4. Proses Items (Stok & HPP)
  for v_item in select * from jsonb_to_recordset(p_items) as x(item_id uuid, qty numeric, unit_price numeric)
  loop
    -- Ambil avg_cost saat ini
    select avg_cost into v_current_avg_cost from items where id = v_item.item_id;
    
    -- Hitung total COGS untuk item ini
    v_total_cogs := v_total_cogs + (v_current_avg_cost * v_item.qty);

    -- Kurangi Stok
    insert into stock_movements (item_id, qty_delta, unit_cost, ref_type, ref_id)
    values (v_item.item_id, -v_item.qty, v_current_avg_cost, 'pos_sale', v_journal_id);
  end loop;

  -- 5. Jurnal HPP (Debit HPP, Kredit Persediaan)
  if v_total_cogs > 0 then
    insert into journal_lines (journal_id, account_id, debit, credit)
    values (v_journal_id, p_cogs_account_id, v_total_cogs, 0);
    
    insert into journal_lines (journal_id, account_id, debit, credit)
    values (v_journal_id, p_inventory_account_id, 0, v_total_cogs);
  end if;

  return jsonb_build_object('success', true, 'journal_id', v_journal_id);
end;
$$ language plpgsql security definer;
