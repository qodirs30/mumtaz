-- Migrasi lanjutan Mumtaz: akun COA, status barang, dan shift kasir.
-- Jalankan seluruh isi file ini sekali di Supabase SQL Editor.
-- Aman dijalankan ulang.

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

begin;
-- 11: status barang, shift kasir, dan simpan katalog dengan jenis barang.

alter table public.items add column if not exists is_active boolean not null default true;
alter table public.items add column if not exists show_in_pos boolean not null default true;

-- Kolom baru mengubah urutan keluaran view, jadi view dibuat ulang.
drop view if exists public.catalog_rows;
create view public.catalog_rows with (security_invoker = true) as
select i.*, c.name as category,
  (select coalesce(sum(m.qty_delta), 0) from public.stock_movements m where m.item_id = i.id) as stock
from public.items i
left join public.catalog_categories c on c.id = i.category_id;
grant select on public.catalog_rows to authenticated;

create or replace function public.catalog_save(p_workspace uuid, p_id uuid, p_data jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare product uuid; cat uuid; category_name text := nullif(trim(p_data->>'category'), '');
 sku_value text := trim(p_data->>'sku'); title text := trim(p_data->>'name'); photo text := nullif(p_data->>'photo', '');
 serial text := nullif(trim(p_data->>'serial'), ''); memo text := nullif(trim(p_data->>'notes'), '');
 code text := nullif(trim(p_data->>'barcode'), ''); kind_value text := coalesce(nullif(trim(p_data->>'kind'), ''), 'goods');
 track boolean := coalesce((p_data->>'track_stock')::boolean, true);
 sale numeric; cost numeric; opening numeric; pos_flag boolean := coalesce((p_data->>'show_in_pos')::boolean, true);
begin
 perform 1 from public.workspace_members where workspace_id = p_workspace and user_id = auth.uid()
   and role in ('admin', 'owner') for share;
 if not found then raise insufficient_privilege using message = 'Tidak dapat mengubah katalog.'; end if;
 sale := (p_data->>'sell')::numeric; cost := (p_data->>'cost')::numeric; opening := coalesce((p_data->>'stock')::numeric, 0);
 if coalesce(title, '') = '' or coalesce(sku_value, '') = '' or sale is null or cost is null
    or exists(select from unnest(array[sale, cost, opening]) n where not (n >= 0 and n < 1e17 and n = round(n, 2)))
    or (p_id is not null and p_data ? 'stock') then
   raise invalid_parameter_value using message = 'Periksa nama, SKU, harga, dan stok awal.';
 end if;
 if kind_value not in ('goods', 'service') then
   raise invalid_parameter_value using message = 'Jenis barang tidak dikenal.';
 end if;
 if photo is not null and (photo !~ ('^' || p_workspace::text || '/[0-9a-f-]{36}\.webp$')
    or not exists(select from storage.objects where bucket_id = 'catalog-photos' and name = photo)) then
   raise invalid_parameter_value using message = 'Foto tidak ditemukan.';
 end if;
 if category_name is not null then
   insert into public.catalog_categories(workspace_id, name) values (p_workspace, category_name)
   on conflict (workspace_id, name) do update set name = excluded.name returning id into cat;
 end if;
 if p_id is null then
   insert into public.items(workspace_id, sku, name, sell_price, cost_price, avg_cost, barcode, category_id,
     photo_path, serial_number, notes, kind, track_stock, show_in_pos)
   values (p_workspace, sku_value, title, sale, cost, cost, code, cat, photo, serial, memo, kind_value, track, pos_flag)
   returning id into product;
   if opening > 0 then
     insert into public.stock_movements(item_id, qty_delta, unit_cost, ref_type, ref_id)
     values (product, opening, cost, 'opening', product);
   end if;
 else
   update public.items set sku = sku_value, name = title, sell_price = sale, cost_price = cost, barcode = code,
     category_id = cat, photo_path = photo, serial_number = serial, notes = memo, kind = kind_value,
     track_stock = track, show_in_pos = pos_flag
   where id = p_id and workspace_id = p_workspace returning id into product;
   if not found then raise no_data_found using message = 'Barang tidak ditemukan.'; end if;
 end if;
 return product;
end $$;
revoke all on function public.catalog_save(uuid, uuid, jsonb) from public, anon;
grant execute on function public.catalog_save(uuid, uuid, jsonb) to authenticated;

create or replace function public.catalog_set_flags(p_workspace uuid, p_id uuid, p_active boolean, p_pos boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
 perform 1 from public.workspace_members where workspace_id = p_workspace and user_id = auth.uid()
   and role in ('admin', 'owner') for share;
 if not found then raise insufficient_privilege using message = 'Tidak dapat mengubah status barang.'; end if;
 update public.items set is_active = p_active, show_in_pos = p_pos
 where id = p_id and workspace_id = p_workspace;
 if not found then raise no_data_found using message = 'Barang tidak ditemukan.'; end if;
end $$;
revoke all on function public.catalog_set_flags(uuid, uuid, boolean, boolean) from public, anon;
grant execute on function public.catalog_set_flags(uuid, uuid, boolean, boolean) to authenticated;

-- Satu shift terbuka per workspace.
create unique index if not exists pos_shifts_one_open on public.pos_shifts(workspace_id) where status = 'open';
drop policy if exists pos_shift_insert on public.pos_shifts;
create policy pos_shift_insert on public.pos_shifts for insert to authenticated
 with check (workspace_id in (select id from public.catalog_scope() where role in ('owner', 'admin', 'cashier')));
drop policy if exists pos_shift_update on public.pos_shifts;
create policy pos_shift_update on public.pos_shifts for update to authenticated
 using (workspace_id in (select id from public.catalog_scope() where role in ('owner', 'admin', 'cashier')))
 with check (workspace_id in (select id from public.catalog_scope() where role in ('owner', 'admin', 'cashier')));
commit;
