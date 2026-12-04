begin;
-- Akun COA minimum yang dibutuhkan pos_checkout_atomic untuk setiap workspace.
-- Aman dijalankan berulang: kode akun yang sudah ada tidak diubah.
insert into public.coa_accounts (workspace_id, code, name, category, is_system_account, is_cash_bank, is_active)
select w.id, v.code, v.name, v.category, true, v.is_cash_bank, true
from public.workspaces w
cross join (values
  ('1-1000', 'Kas Toko', 'asset', true),
  ('1-2000', 'Persediaan Barang Dagang', 'asset', false),
  ('4-1000', 'Pendapatan Penjualan', 'revenue', false),
  ('5-1000', 'Harga Pokok Penjualan', 'expense', false)
) as v(code, name, category, is_cash_bank)
on conflict (workspace_id, code) do nothing;
commit;
