import {supabase} from '@/lib/supabase/client';
import {snapshot} from '../receipt/model';
import type {Journal} from './journal';

export type Stored = {id:string; at:string; receipt:unknown; returned_at:string|null; replaces:string|null; replaced_by:string|null; return_reason:string|null};
export type Sale = {journal:Journal; stored?:Stored};
export const pageSize = 20;

export function receiptFor(stored?:Stored) {
  const result = snapshot.safeParse(stored?.receipt);
  if (!result.success || result.data.id !== stored.id) return null;
  return result.data;
}

export async function salesPage(workspace:string, page:number, target:string) {
  let query = supabase.from('journals')
    .select('id,journal_no,txn_date,memo,journal_lines(account_id,debit,credit,coa_accounts!account_id(name,category))')
    .eq('workspace_id',workspace).eq('source_type','pos_sale').eq('status','posted').eq('is_reversal',false);
  if (target) query = query.eq('id',target);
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
