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
