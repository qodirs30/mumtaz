-- Run on a disposable database with migrations 01, 02 and 07 applied.
begin;
insert into workspaces(id,slug,name) values ('aaaaaaaa-0000-0000-0000-000000000001','catalog-test','Test');
insert into workspace_members(workspace_id,user_id,role) select id,'aaaaaaaa-0000-0000-0000-000000000002','owner' from workspaces where slug='catalog-test';
set local role authenticated;
set local request.jwt.claim.sub='aaaaaaaa-0000-0000-0000-000000000002';
do $$ declare product uuid; w uuid := 'aaaaaaaa-0000-0000-0000-000000000001'; begin
 product := public.catalog_save(w,null,'{"sku":"001","name":"Test","category":"Minuman","stock":"3","sell":"5","cost":"2"}');
 if (select stock from catalog_rows where id=product) is distinct from 3 then raise exception 'opening balance'; end if;
 perform public.catalog_save(w,product,'{"sku":"001","name":"Updated","category":"Minuman","sell":"6","cost":"2"}');
 if (select count(*) from stock_movements where item_id=product) <> 1 then raise exception 'replayed opening'; end if;
 begin perform public.catalog_save(w,null,'{"sku":"001","name":"Dup","category":"Rollback","sell":"1","cost":"1","stock":"1"}'); raise exception 'accepted duplicate'; exception when unique_violation then null; end;
 if exists(select from catalog_categories where name='Rollback') then raise exception 'partial save'; end if;
end $$;
reset role;
update workspace_members set role='staff' where workspace_id='aaaaaaaa-0000-0000-0000-000000000001';
set local role authenticated;
do $$ begin perform public.catalog_save('aaaaaaaa-0000-0000-0000-000000000001',null,'{}'); raise exception 'allowed staff'; exception when insufficient_privilege then null; end $$;
set local request.jwt.claim.sub='aaaaaaaa-0000-0000-0000-000000000003';
do $$ begin if exists(select from catalog_rows where sku='001') or exists(select from catalog_scope('catalog-test')) then raise exception 'tenant leak'; end if; end $$;
rollback;
