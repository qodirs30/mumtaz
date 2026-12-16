import {supabase} from '@/lib/supabase/client';
import {snapshot} from '../receipt/model';
import type {Journal} from './journal';

export type Stored = {id:string; at:string; receipt:unknown; returned_at:string|null; replaces:string|null; replaced_by:string|null; return_reason:string|null};
export type Sale = {journal:Journal; stored?:Stored};
export type SalesFilter = {q?:string; from?:string; to?:string};
export const pageSize = 20;

export function receiptFor(stored?:Stored) {
  const result = snapshot.safeParse(stored?.receipt);
  if (!result.success || result.data.id !== stored.id) return null;
  return result.data;
}

export async function salesPage(workspace:string, page:number, target:string, filter:SalesFilter = {}) {
  const q = (filter.q || '').trim();
  const from = (filter.from || '').trim();
  const to = (filter.to || '').trim();

  if (q && !target) {
    const pattern = `%${q}%`;
    let byNoQuery = supabase.from('journals')
      .select('id,journal_no,txn_date,memo,journal_lines(account_id,debit,credit,coa_accounts!account_id(name,category))')
      .eq('workspace_id',workspace).eq('source_type','pos_sale').eq('status','posted').eq('is_reversal',false)
      .ilike('journal_no', pattern);
    if (from) byNoQuery = byNoQuery.gte('txn_date', from);
    if (to) byNoQuery = byNoQuery.lte('txn_date', to);

    const [byNo, byCustomer] = await Promise.all([
      byNoQuery.order('txn_date',{ascending:false}).order('created_at',{ascending:false}).order('id',{ascending:false})
        .limit(100).returns<Journal[]>(),
      supabase.from('pos_receipts')
        .select('id')
        .eq('workspace_id',workspace)
        .ilike('receipt->>customer_name', pattern)
        .limit(100),
    ]);
    if (byNo.error) throw Error('Jurnal penjualan tidak dapat dimuat.');
    if (byCustomer.error) throw Error('Status struk tidak dapat diperiksa.');

    const map = new Map<string,Journal>();
    for (const j of byNo.data) map.set(j.id, j);

    const missingIds = (byCustomer.data || []).map(r => r.id).filter(id => !map.has(id));
    if (missingIds.length) {
      let extra = supabase.from('journals')
        .select('id,journal_no,txn_date,memo,journal_lines(account_id,debit,credit,coa_accounts!account_id(name,category))')
        .eq('workspace_id',workspace).eq('source_type','pos_sale').eq('status','posted').eq('is_reversal',false)
        .in('id', missingIds);
      if (from) extra = extra.gte('txn_date', from);
      if (to) extra = extra.lte('txn_date', to);
      const extraRes = await extra.returns<Journal[]>();
      if (extraRes.error) throw Error('Jurnal penjualan tidak dapat dimuat.');
      for (const j of extraRes.data) map.set(j.id, j);
    }

    const merged = Array.from(map.values()).sort((a,b) =>
      b.txn_date.localeCompare(a.txn_date) || b.id.localeCompare(a.id)
    );
    const start = page * pageSize;
    const journals = merged.slice(start, start + pageSize);
    const byId = new Map<string,Stored>();
    if (journals.length) {
      const receipts = await supabase.from('pos_receipts').select('id,at,receipt,returned_at,replaces,replaced_by,return_reason')
        .eq('workspace_id',workspace).in('id',journals.map(j=>j.id));
      if (receipts.error) throw Error('Status struk tidak dapat diperiksa.');
      for (const row of receipts.data) byId.set(row.id,row);
    }
    return {rows:journals.map(journal=>({journal,stored:byId.get(journal.id)})), more:merged.length > start + pageSize};
  }

  let query = supabase.from('journals')
    .select('id,journal_no,txn_date,memo,journal_lines(account_id,debit,credit,coa_accounts!account_id(name,category))')
    .eq('workspace_id',workspace).eq('source_type','pos_sale').eq('status','posted').eq('is_reversal',false);
  if (target) query = query.eq('id',target);
  if (!target && from) query = query.gte('txn_date', from);
  if (!target && to) query = query.lte('txn_date', to);
  const start = page * pageSize;
  const result = await query.order('txn_date',{ascending:false}).order('created_at',{ascending:false})
    .order('id',{ascending:false}).range(start,start+pageSize).returns<Journal[]>();
  if (result.error) throw Error('Jurnal penjualan tidak dapat dimuat.');
  const journals = result.data.slice(0,pageSize);
  const byId = new Map<string,Stored>();
  if (journals.length) {
    const receipts = await supabase.from('pos_receipts').select('id,at,receipt,returned_at,replaces,replaced_by,return_reason')
      .eq('workspace_id',workspace).in('id',journals.map(j=>j.id));
    if (receipts.error) throw Error('Status struk tidak dapat diperiksa.');
    for (const row of receipts.data) byId.set(row.id,row);
  }
  return {rows:journals.map(journal=>({journal,stored:byId.get(journal.id)})), more:result.data.length>pageSize};
}
