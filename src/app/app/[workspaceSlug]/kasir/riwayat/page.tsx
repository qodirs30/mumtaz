'use client';
import Link from 'next/link';
import {useEffect,useRef,useState} from 'react';
import {supabase} from '@/lib/supabase/client';
import {scopeFor,type Scope} from '@/lib/catalog';
import RevisionForm from './RevisionForm';
import Receipt from '../receipt/Receipt';
import {snapshot,money} from '../receipt/model';

type Row={id:string;at:string;receipt:unknown;returned_at:string|null;replaces:string|null;replaced_by:string|null;return_reason:string|null};
function History({slug,target}:{slug:string;target:string}) {
  const [scope,setScope]=useState<Scope|null>(null),[rows,setRows]=useState<Row[]>([]),[selected,select]=useState(target);
  const [page,setPage]=useState(0),[refresh,reload]=useState(0),[loading,setLoading]=useState(true),[error,setError]=useState('');
  const [reason,setReason]=useState(''),[busy,setBusy]=useState(false),lock=useRef(false);
  useEffect(()=>{let active=true;setLoading(true);setError('');setRows([]);setReason('');
    async function load(){try{const s=await scopeFor(slug);let query=supabase.from('pos_receipts').select('id,at,receipt,returned_at,replaces,replaced_by,return_reason').eq('workspace_id',s.id);if(target)query=query.eq('id',target);const result=await query.order('at',{ascending:false}).order('id',{ascending:false}).range(page*20,page*20+20);
      if(result.error)throw result.error;if(active){setRows(result.data as Row[]);setScope(s);}
    }catch(e){if(active)setError((e as Error).message);}finally{if(active)setLoading(false);}}
    void load();return()=>{active=false;};},[slug,page,refresh,target]);
  const row=rows.slice(0,20).find(r=>r.id===selected), parsed=snapshot.safeParse(row?.receipt);
  const eligible=scope && ['owner','admin'].includes(scope.role) && row && !row.returned_at && parsed.success && parsed.data.id===row.id;
  async function refund(){if(!eligible||lock.current||!reason.trim()||!window.confirm(`Retur penuh ${money(parsed.data.total)} untuk ${row.id}?`))return;
    lock.current=true;setBusy(true);setError('');try{const result=await supabase.rpc('pos_return_v2',{p_workspace_id:scope.id,p_receipt_id:row.id,p_reason:reason.trim()});if(result.error)throw result.error;reload(i=>i+1);
    }catch(e){setError('Retur belum terkonfirmasi. Muat ulang riwayat: '+(e as Error).message);}finally{lock.current=false;setBusy(false);}}
  return <main className="space-y-4"><Link className="underline" href={`/app/${slug}/kasir`}>Kembali ke kasir</Link><h1 className="text-2xl font-bold">Riwayat struk</h1><p>Hanya transaksi dengan struk tersimpan yang dapat dicetak ulang.</p>
    {error && <p role="alert">{error}</p>}<button className="underline" disabled={busy||loading} onClick={()=>reload(i=>i+1)}>Muat ulang</button>
    {loading?<p role="status">Memuat struk…</p>:<><ul>{rows.slice(0,20).map(r=><li key={r.id}><button className="min-h-11 underline" disabled={busy} onClick={()=>{select(r.id);setReason('');}}>{new Date(r.at).toLocaleString('id-ID')} · {r.id}{r.returned_at?' · Diretur':''}</button></li>)}</ul>{!rows.length&&!error&&<p>Tidak ada struk tersimpan.</p>}<div className="flex gap-3"><button disabled={busy||page===0} onClick={()=>setPage(i=>i-1)}>Sebelumnya</button><button disabled={busy||rows.length<=20} onClick={()=>setPage(i=>i+1)}>Berikutnya</button></div></>}
    {row && (parsed.success && parsed.data.id===row.id ? <section className="mumtaz-card p-4"><Receipt key={row.id} data={parsed.data}/>{row.replaces && <a className="block underline" href={`?receipt=${row.replaces}`}>Lihat struk asal · {row.replaces}</a>}{row.replaced_by && <a className="block underline" href={`?receipt=${row.replaced_by}`}>Lihat struk pengganti · {row.replaced_by}</a>}{row.return_reason && <p>Alasan: {row.return_reason}</p>}{eligible && <RevisionForm key={row.id} data={parsed.data} workspace={scope.id} done={id=>window.location.assign(`?receipt=${id}`)}/>} {row.returned_at && <p>Diretur: {new Date(row.returned_at).toLocaleString('id-ID')}</p>}{eligible && <div className="mt-4 space-y-2"><label>Alasan retur penuh<input className="mumtaz-input" value={reason} disabled={busy} onChange={e=>setReason(e.target.value)}/></label><button className="mumtaz-btn-pink" disabled={busy||!reason.trim()} onClick={refund}>Retur penuh · {money(parsed.data.total)}</button></div>}</section>:<p role="alert">Snapshot struk tidak lengkap. Cetak ulang dan retur tidak tersedia.</p>)}
  </main>;
}
export default function Page({params,searchParams}:{params:{workspaceSlug:string};searchParams:{receipt?:string}}){const target=searchParams.receipt||'';return <History key={params.workspaceSlug+target} slug={params.workspaceSlug} target={target}/>;}
