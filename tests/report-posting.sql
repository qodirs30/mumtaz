-- Disposable DB, after migration 14.
begin;
insert into workspace_members(workspace_id,user_id,role) select id,'14000000-0000-0000-0000-000000000002','owner' from workspaces where slug='mumtaz';
insert into items(id,workspace_id,sku,name,avg_cost) select '14000000-0000-0000-0000-000000000003',id,'report-test','Barang',10 from workspaces where slug='mumtaz';
insert into stock_movements(item_id,qty_delta,unit_cost) values ('14000000-0000-0000-0000-000000000003',2,10);
set local role authenticated;
set local request.jwt.claim.sub='14000000-0000-0000-0000-000000000002';
do $$ declare w uuid := (select id from catalog_scope('mumtaz')); i uuid := '14000000-0000-0000-0000-000000000003'; j uuid; begin
 if has_function_privilege('anon','report_post(uuid,uuid,text,text,numeric,uuid,numeric)','execute') then raise exception 'anonymous posting'; end if;
 begin perform report_post(gen_random_uuid(),gen_random_uuid(),'expense','test',10,null,null); raise exception 'nonmember accepted'; exception when insufficient_privilege then null; end;
 begin perform report_post(w,gen_random_uuid(),'purchase','test',10,gen_random_uuid(),1); raise exception 'foreign item accepted'; exception when invalid_parameter_value then null; end;
 j := report_post(w,gen_random_uuid(),'purchase','stok',30,i,2);
 assert (select avg_cost=20 from items where id=i);
 assert (select sum(qty_delta)=4 from stock_movements where item_id=i);
 assert (select count(*)=2 and sum(debit)=60 and sum(credit)=60 from journal_lines where journal_id=j);
 assert (select sum(credit)=60 from journal_lines l join coa_accounts a on a.id=l.account_id where journal_id=j and code='1-1100');
 j := report_post(w,gen_random_uuid(),'expense','listrik',25,null,null);
 assert (select sum(debit)=25 and sum(credit)=25 from journal_lines where journal_id=j);
 assert not exists(select from stock_movements where ref_id=j);
 assert (select net=-25 and expenses=25 and gross=0 from report_profit(w,current_date,current_date));
end $$;
reset role;
-- Use swapped journal sides, exactly as pos_return_v2 posts a refund.
insert into journals(workspace_id,journal_no,txn_date,source_type,memo,status,is_reversal)
select w.id,'test-'||v.rev,current_date-v.days,'pos_sale','POS cash / test','posted',v.rev
from workspaces w cross join (values(false,1),(true,0)) v(rev,days) where w.slug='mumtaz';
insert into journal_lines(journal_id,account_id,debit,credit)
select j.id,a.id,case when j.is_reversal then v.c else v.d end,case when j.is_reversal then v.d else v.c end
from journals j cross join (values('1-1000',100,0),('4-1000',0,100),('5-1000',40,0),('1-2000',0,40)) v(code,d,c)
join coa_accounts a on a.code=v.code where a.workspace_id=j.workspace_id and j.journal_no in ('test-true','test-false');
set local role authenticated;
do $$ declare w uuid := (select id from catalog_scope('mumtaz')); begin
 assert (select omzet=-100 and hpp=-40 and cash=-100 and net=-85 and sales=0 and refunds=1 from report_profit(w,current_date,current_date));
 assert (select omzet=0 and hpp=0 and cash=0 and net=-25 and sales=1 and refunds=1 from report_profit(w,current_date-1,current_date));
end $$;
reset role;
update workspace_members set role='cashier' where user_id='14000000-0000-0000-0000-000000000002';
set local role authenticated;
do $$ begin
 perform report_post((select id from catalog_scope('mumtaz')),gen_random_uuid(),'expense','test',10,null,null);
 raise exception 'cashier posted expense'; exception when insufficient_privilege then null;
end $$;
set local request.jwt.claim.sub='14000000-0000-0000-0000-000000000001';
do $$ begin
 assert not exists(select from journals where journal_no='test-true');
 assert not exists(select from journal_lines);
end $$;
rollback;
