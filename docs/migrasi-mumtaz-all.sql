-- Gabungan Migrasi 01 s/d 08 untuk Mumtaz (jalankan 1x di Supabase SQL Editor)


-- ==================== 01_init_schema.sql ====================
-- Enable RLS
create extension if not exists "uuid-ossp";

-- 1. Workspaces
create table workspaces (
  id uuid default uuid_generate_v4() primary key,
  slug text unique not null,
  name text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. Workspace Members (Relasi User ke Workspace)
create table workspace_members (
  id uuid default uuid_generate_v4() primary key,
  workspace_id uuid references workspaces(id) on delete cascade,
  user_id uuid not null, -- Sesuai auth.users di Supabase
  role text check (role in ('owner', 'admin', 'cashier', 'staff')) default 'staff',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(workspace_id, user_id)
);

-- 3. COA Accounts
create table coa_accounts (
  id uuid default uuid_generate_v4() primary key,
  workspace_id uuid references workspaces(id) on delete cascade,
  code text not null,
  name text not null,
  category text check (category in ('asset', 'liability', 'equity', 'revenue', 'expense')),
  is_system_account boolean default false,
  is_cash_bank boolean default false,
  is_active boolean default true,
  unique(workspace_id, code)
);

-- 4. POS Shifts
create table pos_shifts (
  id uuid default uuid_generate_v4() primary key,
  workspace_id uuid references workspaces(id) on delete cascade,
  shift_code text not null,
  cashier_name text not null,
  opened_at timestamp with time zone default timezone('utc'::text, now()) not null,
  closed_at timestamp with time zone,
  opening_cash numeric(19, 2) default 0,
  expected_cash numeric(19, 2),
  counted_cash numeric(19, 2),
  variance_amount numeric(19, 2),
  status text check (status in ('open', 'closed')) default 'open'
);

-- RLS Policies
alter table workspaces enable row level security;
alter table workspace_members enable row level security;
alter table coa_accounts enable row level security;
alter table pos_shifts enable row level security;

-- Policies
create policy "Users can view members of their workspace" on workspace_members
  for select using (workspace_id in (select workspace_id from workspace_members where user_id = auth.uid()));

create policy "Users can view their workspaces" on workspaces
  for select using (id in (select workspace_id from workspace_members where user_id = auth.uid()));

create policy "Users can view COA" on coa_accounts
  for select using (workspace_id in (select workspace_id from workspace_members where user_id = auth.uid()));

create policy "Users can view POS shifts" on pos_shifts
  for select using (workspace_id in (select workspace_id from workspace_members where user_id = auth.uid()));


-- ==================== 02_inventory_schema.sql ====================
-- Items table (Catalog)
create table items (
  id uuid default uuid_generate_v4() primary key,
  workspace_id uuid references workspaces(id) on delete cascade,
  sku text not null,
  barcode text,
  name text not null,
  kind text check (kind in ('goods', 'service')) default 'goods',
  track_stock boolean default true,
  cost_price numeric(19, 2) default 0,
  avg_cost numeric(19, 2) default 0,
  sell_price numeric(19, 2) default 0,
  tax_rate numeric(5, 2) default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(workspace_id, sku)
);

-- Stock Movements
create table stock_movements (
  id uuid default uuid_generate_v4() primary key,
  item_id uuid references items(id) on delete cascade,
  qty_delta numeric(19, 2) not null,
  unit_cost numeric(19, 2) not null,
  ref_type text, -- e.g., 'pos_sale', 'purchase', 'opname'
  ref_id uuid,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- RLS
alter table items enable row level security;
alter table stock_movements enable row level security;

create policy "Users can view items in their workspace" on items
  for select using (workspace_id in (select workspace_id from workspace_members where user_id = auth.uid()));

create policy "Users can view stock movements" on stock_movements
  for select using (item_id in (select id from items where workspace_id in (select workspace_id from workspace_members where user_id = auth.uid())));


-- ==================== 03_accounting_ai_schema.sql ====================
-- Journals
create table journals (
  id uuid default uuid_generate_v4() primary key,
  workspace_id uuid references workspaces(id) on delete cascade,
  journal_no text not null,
  txn_date date not null default current_date,
  source_type text check (source_type in ('pos_sale', 'purchase', 'expense', 'manual')),
  source_id uuid,
  memo text,
  status text check (status in ('draft', 'posted')) default 'draft',
  is_reversal boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(workspace_id, journal_no)
);

-- Journal Lines
create table journal_lines (
  id uuid default uuid_generate_v4() primary key,
  journal_id uuid references journals(id) on delete cascade,
  account_id uuid references coa_accounts(id) on delete restrict,
  debit numeric(19, 2) default 0,
  credit numeric(19, 2) default 0,
  cost_center_id uuid -- optional untuk departemen/cabang
);

-- AI Draft Actions
create table ai_draft_actions (
  id uuid default uuid_generate_v4() primary key,
  workspace_id uuid references workspaces(id) on delete cascade,
  action_type text not null,
  payload_json jsonb not null,
  status text check (status in ('pending', 'approved', 'rejected', 'executed')) default 'pending',
  idempotency_key text unique not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- RLS
alter table journals enable row level security;
alter table journal_lines enable row level security;
alter table ai_draft_actions enable row level security;

create policy "Users can view journals" on journals
  for select using (workspace_id in (select workspace_id from workspace_members where user_id = auth.uid()));

create policy "Users can view journal lines" on journal_lines
  for select using (journal_id in (select id from journals where workspace_id in (select workspace_id from workspace_members where user_id = auth.uid())));

create policy "Users can view AI drafts" on ai_draft_actions
  for select using (workspace_id in (select workspace_id from workspace_members where user_id = auth.uid()));


-- ==================== 04_pos_atomic_function.sql ====================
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


-- ==================== 05_suppliers.sql ====================
begin;
create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null check (name ~ '[^[:space:]]'),
  contact text, email text, phone text, npwp text, address text, bank_account text, notes text
);
create index suppliers_workspace_name_idx on public.suppliers(workspace_id, name, id);
alter table public.suppliers enable row level security;
revoke all on public.suppliers from public, anon, authenticated;
grant select, insert(workspace_id,name,contact,email,phone,npwp,address,bank_account,notes) on public.suppliers to authenticated;

-- The base workspace_members SELECT policy references itself. Read only the
-- caller's membership here rather than changing policies for other modules.
create schema supplier_private;
revoke all on schema supplier_private from public, anon, authenticated;
grant usage on schema supplier_private to authenticated;
create function supplier_private.workspaces() returns table(id uuid, slug text)
language sql stable security definer set search_path = '' as $$
  select w.id, w.slug from public.workspace_members m join public.workspaces w on w.id=m.workspace_id
  where m.user_id=(select auth.uid())
$$;
revoke all on function supplier_private.workspaces() from public, anon;
grant execute on function supplier_private.workspaces() to authenticated;
create function public.supplier_workspace(workspace_slug text) returns uuid
language sql stable security invoker set search_path = '' as $$
  select id from supplier_private.workspaces() where slug=workspace_slug
$$;
revoke all on function public.supplier_workspace(text) from public, anon;
grant execute on function public.supplier_workspace(text) to authenticated;
create policy supplier_read on public.suppliers for select to authenticated
using (workspace_id in (select id from supplier_private.workspaces()));
create policy supplier_create on public.suppliers for insert to authenticated
with check (workspace_id in (select id from supplier_private.workspaces()));
commit;


-- ==================== 06_pos_checkout_hardening.sql ====================
BEGIN;
-- Preserve the 04 RPC signature. Only the owner writes ledger rows; callers get EXECUTE.
CREATE OR REPLACE FUNCTION public.pos_checkout_atomic(
 p_workspace_id uuid, p_cashier_id uuid, p_items jsonb, p_payment_method text,
 p_total_amount numeric, p_cash_account_id uuid, p_revenue_account_id uuid,
 p_inventory_account_id uuid, p_cogs_account_id uuid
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
 IF sales<=0 OR sales IS DISTINCT FROM p_total_amount THEN RAISE invalid_parameter_value USING MESSAGE='Checkout total mismatch'; END IF;
 INSERT INTO public.journals(id,workspace_id,journal_no,source_type,memo,status)
   VALUES(j,p_workspace_id,'POS-'||j,'pos_sale','POS '||p_payment_method||' / '||actor,'posted');
 INSERT INTO public.journal_lines(journal_id,account_id,debit,credit) VALUES
   (j,p_cash_account_id,sales,0),(j,p_revenue_account_id,0,sales);
 IF costs>0 THEN
   INSERT INTO public.journal_lines(journal_id,account_id,debit,credit) VALUES
     (j,p_cogs_account_id,costs,0),(j,p_inventory_account_id,0,costs);
 END IF;
 RETURN jsonb_build_object('success',true,'journal_id',j);
END $$;
REVOKE ALL ON FUNCTION public.pos_checkout_atomic(uuid,uuid,jsonb,text,numeric,uuid,uuid,uuid,uuid) FROM PUBLIC, anon, service_role;
GRANT EXECUTE ON FUNCTION public.pos_checkout_atomic(uuid,uuid,jsonb,text,numeric,uuid,uuid,uuid,uuid) TO authenticated;
COMMIT;


-- ==================== 07_catalog.sql ====================
begin;
-- Avoid the recursive membership SELECT policy in 01 without changing team visibility.
create function public.catalog_scope(p_slug text default null) returns table(id uuid,slug text,role text)
language sql stable security definer set search_path='' as $$
 select w.id,w.slug,m.role from public.workspace_members m join public.workspaces w on w.id=m.workspace_id
 where m.user_id=auth.uid() and (p_slug is null or w.slug=p_slug)
$$;
revoke all on function public.catalog_scope(text) from public,anon;
grant execute on function public.catalog_scope(text) to authenticated;
create table public.catalog_categories(id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces on delete cascade, name text not null check(length(trim(name))>0),unique(workspace_id,name),unique(workspace_id,id));
alter table public.catalog_categories enable row level security;
create policy catalog_member_categories on public.catalog_categories for select to authenticated using(workspace_id in(select id from public.catalog_scope()));
revoke all on public.catalog_categories from public,anon,authenticated;
grant select on public.catalog_categories to authenticated;
alter table public.items add column category_id uuid, add column serial_number text, add column notes text, add column photo_path text,
 add foreign key(workspace_id,category_id) references public.catalog_categories(workspace_id,id);
drop policy "Users can view items in their workspace" on public.items;
create policy catalog_member_items on public.items for select to authenticated using(workspace_id in(select id from public.catalog_scope()));
drop policy "Users can view stock movements" on public.stock_movements;
create policy catalog_member_movements on public.stock_movements for select to authenticated using(item_id in(select id from public.items));
create index if not exists catalog_stock_item on public.stock_movements(item_id);
create view public.catalog_rows with(security_invoker=true) as select i.*,c.name as category,
 (select coalesce(sum(m.qty_delta),0) from public.stock_movements m where m.item_id=i.id) as stock
 from public.items i left join public.catalog_categories c on c.id=i.category_id;
grant select on public.catalog_rows, public.items, public.stock_movements to authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('catalog-photos','catalog-photos',false,153600,array['image/webp']);
create policy catalog_photo_read on storage.objects for select to authenticated using(bucket_id='catalog-photos' and split_part(name,'/',1) in(select id::text from public.catalog_scope()));
create policy catalog_photo_insert on storage.objects for insert to authenticated with check(bucket_id='catalog-photos' and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.webp$' and split_part(name,'/',1) in(select id::text from public.catalog_scope() where role in('admin','owner')));
create policy catalog_photo_delete on storage.objects for delete to authenticated using(bucket_id='catalog-photos' and split_part(name,'/',1) in(select id::text from public.catalog_scope() where role in('admin','owner')));

create function public.catalog_save(p_workspace uuid,p_id uuid,p_data jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare product uuid; cat uuid; category_name text:=nullif(trim(p_data->>'category'),'');
 sku_value text:=trim(p_data->>'sku'); title text:=trim(p_data->>'name'); photo text:=nullif(p_data->>'photo','');
 serial text:=nullif(trim(p_data->>'serial'),''); memo text:=nullif(trim(p_data->>'notes'),''); code text:=nullif(trim(p_data->>'barcode'),'');
 sale numeric; cost numeric; opening numeric;
begin
 perform 1 from public.workspace_members where workspace_id=p_workspace and user_id=auth.uid() and role in('admin','owner') for share;
 if not found then raise insufficient_privilege using message='Tidak dapat mengubah katalog.'; end if;
 sale:=(p_data->>'sell')::numeric; cost:=(p_data->>'cost')::numeric; opening:=coalesce((p_data->>'stock')::numeric,0);
 if coalesce(title,'')='' or coalesce(sku_value,'')='' or sale is null or cost is null or exists(select from unnest(array[sale,cost,opening]) n where not(n>=0 and n<1e17 and n=round(n,2))) or (p_id is not null and p_data ? 'stock') then raise invalid_parameter_value using message='Periksa nama, SKU, harga, dan stok awal.'; end if;
 if photo is not null and (photo !~ ('^'||p_workspace::text||'/[0-9a-f-]{36}\.webp$') or not exists(select from storage.objects where bucket_id='catalog-photos' and name=photo)) then raise invalid_parameter_value using message='Foto tidak ditemukan.'; end if;
 if category_name is not null then insert into public.catalog_categories(workspace_id,name) values(p_workspace,category_name) on conflict(workspace_id,name) do update set name=excluded.name returning id into cat; end if;
 if p_id is null then
 insert into public.items(workspace_id,sku,name,sell_price,cost_price,avg_cost,barcode,category_id,photo_path,serial_number,notes) values(p_workspace,sku_value,title,sale,cost,cost,code,cat,photo,serial,memo) returning id into product;
 if opening>0 then insert into public.stock_movements(item_id,qty_delta,unit_cost,ref_type,ref_id) values(product,opening,cost,'opening',product); end if;
 else
 update public.items set sku=sku_value,name=title,sell_price=sale,cost_price=cost,barcode=code,category_id=cat,photo_path=photo,serial_number=serial,notes=memo where id=p_id and workspace_id=p_workspace returning id into product;
 if not found then raise no_data_found using message='Barang tidak ditemukan.'; end if;
 end if;
 return product;
end $$;
revoke all on function public.catalog_save(uuid,uuid,jsonb) from public,anon;
grant execute on function public.catalog_save(uuid,uuid,jsonb) to authenticated;
commit;


-- ==================== 08_store_profile.sql ====================
begin;
-- Base membership RLS recurses. This lookup only exposes the caller's memberships.
create schema profile_private;
revoke all on schema profile_private from public;
grant usage on schema profile_private to authenticated;
create function profile_private.memberships() returns table(id uuid,slug text,name text,role text)
language sql stable security definer set search_path='' as $$
 select w.id,w.slug,w.name,m.role from public.workspace_members m join public.workspaces w on w.id=m.workspace_id where m.user_id=(select auth.uid())
$$;
revoke all on function profile_private.memberships() from public;
grant execute on function profile_private.memberships() to authenticated;
create function public.profile_workspace(workspace_slug text) returns table(id uuid,name text,role text)
language sql stable security invoker set search_path='' as $$
 select m.id,m.name,m.role from profile_private.memberships() m where m.slug=workspace_slug
$$;
revoke all on function public.profile_workspace(text) from public,anon;
grant execute on function public.profile_workspace(text) to authenticated;
create table public.store_profiles(
 workspace_id uuid primary key references public.workspaces on delete cascade,
 name text not null check(length(name)<=120 and name ~ '[^[:space:]]'), address text not null default '' check(length(address)<=500),
 paper_mm smallint not null default 58 check(paper_mm in (58,80)), logo_path text, qris_path text,
 check(logo_path ~ ('^'||workspace_id||'/logo/[0-9a-f-]{36}[.](jpg|png)$')),
 check(qris_path ~ ('^'||workspace_id||'/qris/[0-9a-f-]{36}[.](jpg|png)$'))
);
alter table public.store_profiles enable row level security;
revoke all on public.store_profiles from public,anon,authenticated;
grant select, insert, update(name,address,paper_mm,logo_path,qris_path) on public.store_profiles to authenticated;
create policy profile_read on public.store_profiles for select to authenticated using(workspace_id in(select id from profile_private.memberships()));
create policy profile_insert on public.store_profiles for insert to authenticated with check(workspace_id in(select id from profile_private.memberships() where role in ('admin','owner')));
create policy profile_update on public.store_profiles for update to authenticated using(workspace_id in(select id from profile_private.memberships() where role in ('admin','owner'))) with check(workspace_id in(select id from profile_private.memberships() where role in ('admin','owner')));
create function profile_private.guard_qris() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if new.qris_path is distinct from (case when tg_op='UPDATE' then old.qris_path else null end) and not exists(select from profile_private.memberships() where id=new.workspace_id and role='owner') then
 raise insufficient_privilege using message='Hanya owner dapat mengubah QRIS'; end if;
 return new;
end $$;
create trigger profile_guard before insert or update on public.store_profiles for each row execute function profile_private.guard_qris();
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('store-profile','store-profile',false,5242880,array['image/png','image/jpeg']);
create policy profile_asset_read on storage.objects for select to authenticated using(bucket_id='store-profile' and split_part(name,'/',1) in(select id::text from profile_private.memberships()));
-- Immutable object names: no overwrite, move or delete permission for clients.
create policy profile_asset_upload on storage.objects for insert to authenticated with check(bucket_id='store-profile' and name ~ '^[0-9a-f-]{36}/(logo|qris)/[0-9a-f-]{36}[.](jpg|png)$' and exists(select from profile_private.memberships() m where m.id::text=split_part(storage.objects.name,'/',1) and (m.role='owner' or (m.role='admin' and split_part(storage.objects.name,'/',2)='logo'))));
commit;
