begin;
-- Dedicated bank and operating expense accounts; inventory uses the POS inventory code.
insert into public.coa_accounts(workspace_id,code,name,category,is_cash_bank,is_system_account)
select w.id,v.code,v.name,v.category,v.bank,true from public.workspaces w cross join (values
 ('1-1100','Bank operasional (di luar laci)','asset',true),
 ('6-1000','Beban operasional','expense',false)
) v(code,name,category,bank) on conflict(workspace_id,code) do nothing;

grant select on public.journals,public.journal_lines,public.coa_accounts to authenticated;
create function public.report_post(p_workspace uuid,p_request uuid,p_kind text,p_memo text,
 p_amount numeric,p_item uuid,p_qty numeric) returns uuid language plpgsql security definer set search_path='' as $$
declare j uuid; debit_account uuid; bank uuid; total numeric; stock numeric; old_cost numeric;
begin
 perform 1 from public.workspace_members where workspace_id=p_workspace and user_id=auth.uid() and role in ('owner','admin') for share;
 if not found then raise insufficient_privilege using message='Hanya pemilik atau admin yang dapat mencatat pembayaran.'; end if;
 if p_request is null or p_kind is null or p_kind not in ('purchase','expense') or coalesce(length(trim(p_memo)),0) not between 1 and 250
 or p_amount is null or not (p_amount>0 and p_amount<1e17 and trunc(p_amount)=p_amount) then
   raise invalid_parameter_value using message='Periksa keterangan dan nominal rupiah.';
 end if;
 total := p_amount;
 if p_kind='purchase' then
   if p_qty is null or not (p_qty>0 and p_qty<1e17 and p_qty=trunc(p_qty)) or p_qty*p_amount>=1e17 then
     raise invalid_parameter_value using message='Jumlah atau nilai pembelian tidak valid.';
   end if;
   select avg_cost into old_cost from public.items where id=p_item and workspace_id=p_workspace and kind='goods' and track_stock and is_active for update;
   if not found or old_cost is null or not(old_cost>=0 and old_cost<1e17) then raise invalid_parameter_value using message='Barang stok tidak tersedia.'; end if;
   select coalesce(sum(qty_delta),0) into stock from public.stock_movements where item_id=p_item;
   if stock<0 then raise check_violation using message='Periksa saldo stok negatif sebelum pembelian.'; end if;
   total := p_qty*p_amount;
 elsif p_item is not null or p_qty is not null then raise invalid_parameter_value using message='Beban tidak mengubah stok.';
 end if;
 select id into bank from public.coa_accounts where workspace_id=p_workspace and code='1-1100' and category='asset' and is_cash_bank and is_active for share;
 select id into debit_account from public.coa_accounts where workspace_id=p_workspace and not is_cash_bank and is_active
 and ((p_kind='purchase' and code='1-2000' and category='asset') or (p_kind='expense' and code='6-1000' and category='expense')) for share;
 if debit_account is null or bank is null then raise check_violation using message='Periksa akun persediaan, beban, dan bank operasional.'; end if;
 -- The workspace journal number is unique; retries cannot post stock or money twice.
 insert into public.journals(workspace_id,journal_no,source_type,status,memo) values(p_workspace,'OP-'||p_request,p_kind,'posted',trim(p_memo)) returning id into j;
 insert into public.journal_lines(journal_id,account_id,debit,credit) values(j,debit_account,total,0),(j,bank,0,total);
 if p_kind='purchase' then
   insert into public.stock_movements(item_id,qty_delta,unit_cost,ref_type,ref_id) values(p_item,p_qty,p_amount,'purchase',j);
   update public.items set avg_cost=round((stock*old_cost+total)/(stock+p_qty),2),cost_price=p_amount where id=p_item;
 end if;
 return j;
end $$;
revoke all on function public.report_post(uuid,uuid,text,text,numeric,uuid,numeric) from public,anon;
grant execute on function public.report_post(uuid,uuid,text,text,numeric,uuid,numeric) to authenticated;
create function public.report_profit(p_workspace uuid,p_from date,p_to date)
returns table(omzet numeric,hpp numeric,gross numeric,expenses numeric,net numeric,cash numeric,sales bigint,refunds bigint)
language sql stable security invoker set search_path='' as $$
 with period as (
   select j.id,j.source_type,j.is_reversal,j.memo from public.journals j where j.workspace_id=p_workspace
   and j.status='posted' and j.source_type in ('pos_sale','expense') and j.txn_date between p_from and p_to
 ), totals as (
   select coalesce(sum(l.credit-l.debit) filter(where p.source_type='pos_sale' and a.category='revenue'),0) r,
   coalesce(sum(l.debit-l.credit) filter(where p.source_type='pos_sale' and a.category='expense'),0) h,
   coalesce(sum(l.debit-l.credit) filter(where p.source_type='expense' and a.category='expense'),0) e,
   coalesce(sum(l.debit-l.credit) filter(where p.source_type='pos_sale' and p.memo like 'POS cash /%' and a.is_cash_bank),0) c
   from period p join public.journal_lines l on l.journal_id=p.id
   join public.coa_accounts a on a.id=l.account_id and a.workspace_id=p_workspace
 ) select r,h,r-h,e,r-h-e,c,
   (select count(*) from period where source_type='pos_sale' and is_reversal is not true),
   (select count(*) from period where source_type='pos_sale' and is_reversal) from totals
$$;
revoke all on function public.report_profit(uuid,date,date) from public,anon;
grant execute on function public.report_profit(uuid,date,date) to authenticated;
notify pgrst,'reload schema';
commit;
